import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsModule } from './analytics/analytics.module';
import { AuthModule } from './auth/auth.module';
import { Event } from './entities/event.entity';
import { Store } from './entities/store.entity';
import { User } from './entities/user.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL'),
        entities: [Store, User, Event],
        // synchronize keeps the schema in sync with entities automatically.
        // Fine for this demo; replace with versioned migrations in production.
        synchronize: true,
        logging: config.get<string>('NODE_ENV') === 'development',
        // Allow enough time for Neon's serverless database to wake from autosuspend
        connectTimeoutMS: 10000,
        extra: {
          connectionTimeoutMillis: 10000,
          idleTimeoutMillis: 30000,
        },
      }),
    }),

    AuthModule,
    AnalyticsModule,
  ],
})
export class AppModule {}
