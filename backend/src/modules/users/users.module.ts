import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PhoneVerification } from './entities/phone-verification.entity';
import { User } from './entities/user.entity';
import { UpdateProfileUseCase } from './use-cases/update-profile.usecase';
import { UsersController } from './users.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User, PhoneVerification])],
  controllers: [UsersController],
  providers: [UpdateProfileUseCase],
})
export class UsersModule {}
