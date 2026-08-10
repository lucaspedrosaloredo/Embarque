import { Controller, Get } from '@nestjs/common';
import { Permission } from '@embarque/shared';
import { UsersService, type UserWithAccess } from './users.service';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /**
   * Exemplo de rota protegida por permissão — o mesmo padrão vale para todos
   * os módulos de domínio que entram nas próximas etapas.
   */
  @Get()
  @RequirePermissions(Permission.USER_READ)
  list(): Promise<UserWithAccess[]> {
    return this.users.listAll();
  }
}
