import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Permite que el frontend consulte la API (desarrollo y Docker)
  app.enableCors({
    origin: ['http://localhost:5173', 'http://localhost:8080'],
    credentials: true,
  });

  // Valida y limpia los datos que llegan en cada petición
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Documentación de la API (punto 15)
  const config = new DocumentBuilder()
    .setTitle('PowerFit Gym API')
    .setDescription('API del sistema de gestión del gimnasio PowerFit')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, config));

  await app.listen(process.env.PORT ?? 3000);
  console.log(`Servidor en http://localhost:${process.env.PORT ?? 3000}`);
}
bootstrap();