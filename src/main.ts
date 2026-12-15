import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

// Direcciones que pueden llamar a la API
const ORIGENES_PERMITIDOS = [
  'http://localhost:5173',
  'http://localhost:8080',
  'https://powerfit-backend-r224.onrender.com',
  'https://powerfit-frontend.vercel.app',
];

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, permitir?: boolean) => void) => {
      // Sin origen: herramientas como Postman o llamadas del mismo servidor
      if (!origin || ORIGENES_PERMITIDOS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origen no permitido por CORS: ${origin}`), false);
      }
    },
    credentials: true,
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('PowerFit Gym API')
    .setDescription('API del sistema de gestión del gimnasio PowerFit')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, config));

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();