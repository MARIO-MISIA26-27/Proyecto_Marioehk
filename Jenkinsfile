pipeline {
  agent any

  tools {
        nodejs 'node24' 
    }

  options {
    skipDefaultCheckout(true)         
    timestamps()
    buildDiscarder(logRotator(numToKeepStr: '10'))
    timeout(time: 30, unit: 'MINUTES')
  }

  triggers {
       pollSCM('H/5 * * * *')
  }

  environment {
    IMAGE_NAME     = "marioehk/proyecto-marioehk"
    VERSION        = "1.0.${BUILD_NUMBER}"
    IMAGE_TAG      = "jenkins-${BUILD_NUMBER}"
    SONAR_HOST     = 'http://host.docker.internal:9000'
    JENKINS_CONTAINER = 'jenkins'
    TRIVY_VERSION  = '0.77.0'                        
  }

  stages {

    stage('1. Clonado del repositorio') {
      steps {
        checkout scm
        sh 'git log -1 --pretty=format:"%h %an %s"'
      }
    }

    stage('2. Instalación de dependencias') {
      steps {
        sh 'which node || true'
        sh 'node --version'
        sh 'npm --version'
        sh 'npm ci --prefer-offline --no-audit'
      }
    }

    stage('3. Tests automatizados') {
      steps {
        sh 'npm test'
      }
      post {
        always {
          junit 'reports/junit.xml'
          archiveArtifacts artifacts: 'coverage/lcov.info', allowEmptyArchive: true
        }
      }
    }

    stage('4. Análisis de calidad (SonarQube)') {
      steps {
        withCredentials([string(credentialsId: 'sonar-token', variable: 'SONAR_TOKEN')]) {
          sh '''
            case "$WORKSPACE" in
              /var/jenkins_home/*) WORKSPACE_SUBPATH="${WORKSPACE#/var/jenkins_home/}" ;;
              *) echo "El workspace no está en el volumen de Jenkins: $WORKSPACE" >&2; exit 1 ;;
            esac
            test -r "$WORKSPACE/sonar-project.properties" || {
              echo "No se puede leer sonar-project.properties en $WORKSPACE" >&2
              exit 1
            }
            JENKINS_VOLUME=$(docker inspect --format '{{range .Mounts}}{{if and (eq .Destination "/var/jenkins_home") (eq .Type "volume")}}{{.Name}}{{end}}{{end}}' "$JENKINS_CONTAINER")
            test -n "$JENKINS_VOLUME" || {
              echo "No se encontró el volumen de /var/jenkins_home en el contenedor $JENKINS_CONTAINER" >&2
              exit 1
            }
            docker run --rm \
              -e "SONAR_HOST_URL=$SONAR_HOST" \
              -e SONAR_TOKEN \
              --mount "type=volume,source=$JENKINS_VOLUME,target=/usr/src,volume-subpath=$WORKSPACE_SUBPATH" \
              sonarsource/sonar-scanner-cli \
              -Dsonar.working.directory=/tmp/sonar-scanner-work \
              -Dsonar.qualitygate.wait=true
          '''
        }
      }
    }

    stage('5. Construcción de la imagen Docker') {
      steps {
        sh 'docker build -f dockerfile -t "$IMAGE_NAME:$IMAGE_TAG" -t "$IMAGE_NAME:latest" .'
        sh 'docker images "$IMAGE_NAME"'
      }
    }

    stage('6. Análisis de vulnerabilidades (Trivy)') {
      steps {
        // Informe completo (no bloquea): HIGH y CRITICAL
        sh '''
          docker run --rm \
            -v /var/run/docker.sock:/var/run/docker.sock \
            -v trivy-cache:/root/.cache/ \
            "aquasec/trivy:$TRIVY_VERSION" image --no-progress \
            --severity HIGH,CRITICAL --exit-code 0 \
            "$IMAGE_NAME:$IMAGE_TAG" > trivy-report.txt
        '''
        // Puerta de seguridad: falla si hay CRITICAL con parche disponible
        sh '''
          docker run --rm \
            -v /var/run/docker.sock:/var/run/docker.sock \
            -v trivy-cache:/root/.cache/ \
            "aquasec/trivy:$TRIVY_VERSION" image --no-progress \
            --severity CRITICAL --ignore-unfixed --exit-code 1 \
            "$IMAGE_NAME:$IMAGE_TAG"
        '''
      }
      post {
        always { archiveArtifacts artifacts: 'trivy-report.txt', allowEmptyArchive: true }
      }
    }

    stage('7. Publicación en DockerHub') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'dockerhub-cred',
                                          usernameVariable: 'DOCKERHUB_USUARIO',
                                          passwordVariable: 'DOCKERHUB_TOKEN')]) {
          sh '''
            set +x
            printf '%s' "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USUARIO" --password-stdin
          '''
          sh 'docker push "$IMAGE_NAME:$IMAGE_TAG"'
          sh 'docker push "$IMAGE_NAME:latest"'
        }
      }
    }
  }

  post {
    always {
      sh 'docker logout'
    }
    success {
      echo "Imagen publicada: https://hub.docker.com/r/${IMAGE_NAME}"
    }
    failure {
      echo 'El pipeline ha fallado: revisa la fase marcada en rojo en Stage View.'
    }
  }
}
