import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { ProductsModule } from './products/products.module';

/**
 * Root module.
 *
 * `ConfigModule.forRoot()` is intentionally unchanged: it keeps the same
 * `envFilePath` precedence and loads the resolved root configuration into
 * `process.env` while this module is being evaluated, i.e. before `bootstrap()`
 * runs `validateEnv()` and before Nest application initialisation (C6).
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    DatabaseModule,
    HealthModule,
    ProductsModule,
  ],
})
export class AppModule {}
