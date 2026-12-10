pipeline {
  agent any

  tools {
    nodejs 'node24'
}

parameters {
  booleanParam(name: 'PUBLICAR',
    defaultValue: true,
    description: 'Subir la imagen a DockerHub')
}
 
environment {
  IMAGEN  = 'marioehk/notas'
  VERSION = "1.0.${env.BUILD_NUMBER}"
}
 
  options {
    skipDefaultCheckout()
    timeout(time: 15, unit: 'MINUTES')
  }

  stages {
    stage('Clonar') {
      steps {
        checkout scm
      }
    }
    stage('Tests') {
      steps {
        sh 'npm ci'
        sh 'npm test'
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
  }

    stage('Publicar') {
      when {
        expression { params.PUBLICAR }
      }
      steps {
        withCredentials([usernamePassword(
            credentialsId: 'dockerhub-cred',
           usernameVariable: 'dockerhub-cred',
            passwordVariable: 'Dockerhub-token')]) {
          sh 'echo "$TOKEN" | docker login -u "$USUARIO" --password-stdin'
          sh "docker push ${IMAGEN}:${VERSION}"
          sh "docker push ${IMAGEN}:latest"
        }
      }
    }
  }

  post {
    always {
      sh 'docker logout'
    }
    success {
      echo "Correcto: ${IMAGEN}:${VERSION}"
    }
    failure {
      echo 'Revisar la etapa en rojo'
    }
  }
}