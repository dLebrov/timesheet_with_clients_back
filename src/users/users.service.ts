import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from 'src/prisma/prisma.service';
import { usersDto } from 'src/swagger-dto/users.dto';
import { AuthService } from './../auth/auth.service';
import {
  CreateUserDto,
  UpdatePasswordDto,
  UpdateProfileDto,
} from './dto/users.dto';

const publicUserSelect = {
  id: true,
  surname: true,
  name: true,
  email: true,
  username: true,
  role: true,
  avatarUrl: true,
  theme: true,
  createdAt: true,
  updatedAt: true,
  clients: {
    include: {
      users: false,
      records: false,
      client_subjects: false,
    },
  },
  services: {
    include: {
      users: false,
      records: false,
    },
  },
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  async getUserByIdService(
    id: number,
  ): Promise<Omit<usersDto, 'password'> | null> {
    return this.prisma.users.findUnique({
      where: { id },
      select: publicUserSelect,
    });
  }

  async updateProfile(
    id: number,
    data: UpdateProfileDto,
  ): Promise<Omit<usersDto, 'password'> | null> {
    const user = await this.prisma.users.findUnique({ where: { id } });
    if (!user) return null;

    return this.prisma.users.update({
      where: { id },
      data,
      select: publicUserSelect,
    });
  }

  async updatePassword(id: number, data: UpdatePasswordDto): Promise<void> {
    const user = await this.prisma.users.findUnique({
      where: { id },
      select: { password: true },
    });
    if (!user) throw new NotFoundException('Пользователь не найден');

    let passwordIsValid = false;
    try {
      passwordIsValid = await argon2.verify(
        user.password,
        data.currentPassword,
      );
    } catch {
      passwordIsValid = false;
    }
    if (!passwordIsValid) {
      throw new UnauthorizedException('Текущий пароль указан неверно');
    }

    const password = await this.hashPassword(data.newPassword);
    await this.prisma.users.update({
      where: { id },
      data: { password },
    });
  }

  async hashPassword(password: string): Promise<string> {
    return await argon2.hash(password);
  }

  async createUser(data: CreateUserDto): Promise<{
    access_token: string;
    user: Omit<usersDto, 'password'>;
  }> {
    const { email, password, username, ...user } = data;

    const existingUser = await this.prisma.users.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    const passwordHash = await this.hashPassword(password);

    const createdUser = await this.prisma.users.create({
      data: {
        email,
        username,
        password: passwordHash,
        ...user,
      },
    });

    return this.auth.loginIn(createdUser.username, password);
  }
}
