import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
  OmitType,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from 'src/jwt/jwt-auth.guard';
import { usersDto } from 'src/swagger-dto/users.dto';
import {
  CreateUserDto,
  UpdatePasswordDto,
  UpdateProfileDto,
} from './dto/users.dto';
import { validateDto } from 'src/utils';
import {
  AuthenticatedUser,
  CurrentUser,
} from 'src/auth/current-user.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { existsSync } from 'fs';
import { unlink } from 'fs/promises';
import { resolve } from 'path';
import {
  AVATAR_DIRECTORY,
  AVATAR_MAX_SIZE,
  avatarFileFilter,
  avatarStorage,
  isValidAvatarContents,
  isValidAvatarFileName,
} from './avatar.storage';

@ApiTags('Пользователи')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
  @Post()
  @ApiOperation({ summary: 'Создать нового пользователя' })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно создан',
    type: [OmitType(usersDto, ['password'])],
  })
  async createUser(@Body() createUserDto: CreateUserDto): Promise<{
    access_token: string;
    user: Omit<usersDto, 'password' | 'clients'>;
  }> {
    const result = validateDto(CreateUserDto, createUserDto);

    if (result.valid && result.data) {
      return this.usersService.createUser(result.data);
    } else {
      throw new BadRequestException(
        result.errors.map((error) => error.message + ','),
      );
    }
  }

  @Get('me')
  @ApiOperation({ summary: 'Получить текущего пользователя' })
  @ApiResponse({
    status: 200,
    description: 'Текущий пользователь',
    type: OmitType(usersDto, ['password']),
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async getCurrentUser(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Omit<usersDto, 'password'> | null> {
    return this.usersService.getUserByIdService(user.id);
  }

  @Get('avatars/:fileName')
  getAvatar(
    @Param('fileName') fileName: string,
    @Res() response: Response,
  ) {
    const filePath = resolve(AVATAR_DIRECTORY, fileName);
    if (!isValidAvatarFileName(fileName) || !existsSync(filePath)) {
      throw new NotFoundException('Аватар не найден');
    }
    return response.sendFile(fileName, { root: AVATAR_DIRECTORY });
  }

  @Patch('me')
  @ApiOperation({ summary: 'Обновить профиль текущего пользователя' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async updateCurrentUser(
    @CurrentUser() user: AuthenticatedUser,
    @Body() data: UpdateProfileDto,
  ): Promise<Omit<usersDto, 'password'> | null> {
    const updatedUser = await this.usersService.updateProfile(user.id, data);
    if (!updatedUser) throw new NotFoundException('Пользователь не найден');
    return updatedUser;
  }

  @Post('me/avatar')
  @ApiOperation({ summary: 'Загрузить аватар текущего пользователя' })
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: avatarStorage,
      fileFilter: avatarFileFilter,
      limits: { fileSize: AVATAR_MAX_SIZE },
    }),
  )
  async uploadAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<Omit<usersDto, 'password'>> {
    if (!file) throw new BadRequestException('Файл аватара не передан');
    if (!(await isValidAvatarContents(file.path, file.mimetype))) {
      await unlink(file.path).catch(() => undefined);
      throw new BadRequestException('Содержимое файла не является JPG или PNG');
    }
    const avatarUrl = `/api/users/avatars/${file.filename}`;
    let updatedUser: Omit<usersDto, 'password'> | null;
    try {
      updatedUser = await this.usersService.updateProfile(user.id, {
        avatarUrl,
      });
    } catch (error) {
      await unlink(file.path).catch(() => undefined);
      throw error;
    }
    if (!updatedUser) {
      await unlink(file.path).catch(() => undefined);
      throw new NotFoundException('Пользователь не найден');
    }
    return updatedUser;
  }

  @Patch('me/password')
  @ApiOperation({ summary: 'Изменить пароль текущего пользователя' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async updateCurrentUserPassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() data: UpdatePasswordDto,
  ): Promise<{ success: true }> {
    await this.usersService.updatePassword(user.id, data);
    return { success: true };
  }
}
