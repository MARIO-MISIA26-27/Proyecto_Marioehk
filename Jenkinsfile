pipeline {
  agent any

  options {
    skipDefaultCheckout(true)          // el clonado se hace en una fase explícita
    timestamps()
    buildDiscarder(logRotator(numToKeepStr: '10'))
    timeout(time: 30, unit: 'MINUTES')
  }

  triggers {
    // Jenkins local no es accesible desde GitHub: se consulta el repo cada 5 min
    pollSCM('H/5 * * * *')
  }

  environment {
    DOCKERHUB_USER = 'marioehk'         
    IMAGE_NAME     = "${DOCKERHUB_USER}/proyecto-marioehk"
    IMAGE_TAG      = "jenkins-${BUILD_NUMBER}"
    SONAR_HOST     = 'http://host.docker.internal:9000'
    TRIVY_VERSION  = '0.77.0'                      
  }

  stages {

    stage('1. Clonado del repositorio') {
      steps {
        checkout scm
        bat 'git log -1 --pretty=format:"%%h %%an %%s"'
      }
    }

    stage('2. Instalación de dependencias') {
      steps {
        bat 'node -v && call npm -v'
        bat 'call npm ci'
      }
    }

    stage('3. Tests automatizados') {
      steps {
        bat 'call npm test'
      }
      post {
        always {
          junit 'reports/junit.xml'
          archiveArtifacts artifacts: 'coverage/lcov.info', allowEmptyArchive: true
        }
      }
    stage('Calidad') {
      steps {
        withSonarQubeEnv('sonarqube') {
        sh "${tool 'sonar-scanner'}/bin/sonar-scanner"
        }
      }
    }
 
    stage('Quality Gate') {
      steps {
        timeout(time: 5, unit: 'MINUTES') {
        waitForQualityGate abortPipeline: true
        }
      }
    }

    stage('Build imagen') {
    steps {
      sh "docker build -t ${IMAGEN}:${VERSION} ."
      sh "docker tag ${IMAGEN}:${VERSION} ${IMAGEN}:latest"
    }

    stage('4. Análisis de calidad (SonarQube)') {
      steps {
        withCredentials([string(credentialsId: 'sonar-token', variable: 'SONAR_TOKEN')]) {
          bat '''
            docker run --rm ^
              -e SONAR_HOST_URL=%SONAR_HOST% ^
              -e SONAR_TOKEN=%SONAR_TOKEN% ^
              -v "%WORKSPACE%:/usr/src" ^
              sonarsource/sonar-scanner-cli ^
              -Dsonar.qualitygate.wait=true
          '''
        }
      }
    }

    stage('5. Construcción de la imagen Docker') {
      steps {
        bat 'docker build -t %IMAGE_NAME%:%IMAGE_TAG% -t %IMAGE_NAME%:latest .'
        bat 'docker images %IMAGE_NAME%'
      }
    }

    stage('6. Análisis de vulnerabilidades (Trivy)') {
      steps {
        
        bat '''
          docker run --rm ^
            -v /var/run/docker.sock:/var/run/docker.sock ^
            -v trivy-cache:/root/.cache/ ^
            aquasec/trivy:%TRIVY_VERSION% image --no-progress ^
            --severity HIGH,CRITICAL --exit-code 0 ^
            %IMAGE_NAME%:%IMAGE_TAG% > trivy-report.txt
        '''
        
        bat '''
          docker run --rm ^
            -v /var/run/docker.sock:/var/run/docker.sock ^
            -v trivy-cache:/root/.cache/ ^
            aquasec/trivy:%TRIVY_VERSION% image --no-progress ^
            --severity CRITICAL --ignore-unfixed --exit-code 1 ^
            %IMAGE_NAME%:%IMAGE_TAG%
        '''
      }
      post {
        always { archiveArtifacts artifacts: 'trivy-report.txt', allowEmptyArchive: true }
      }
    }

    stage('7. Publicación en DockerHub') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'dockerhub-cred',
                                          usernameVariable: 'Dockerhub-usuario',
                                          passwordVariable: 'Dockerhub-token')]) {
          bat 'echo %DH_TOKEN%| docker login -u %DH_USER% --password-stdin'
          bat 'docker push %IMAGE_NAME%:%IMAGE_TAG%'
          bat 'docker push %IMAGE_NAME%:latest'
        }
      }
    }
  }

  post {
    always {
      bat 'docker logout'
    }
    success {
      echo "Imagen publicada: https://hub.docker.com/r/${IMAGE_NAME}"
    }
    failure {
      echo 'El pipeline ha fallado: revisa la fase marcada en rojo en Stage View.'
    }
  }
}