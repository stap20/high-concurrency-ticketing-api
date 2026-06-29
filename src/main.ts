import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableVersioning()
  app.enableShutdownHooks();

  process.on('uncaughtException',(error)=>{
     console.log(error)
     app.close();
  })
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
