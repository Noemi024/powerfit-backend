import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

// Indica qué roles pueden entrar a un endpoint. Ejemplo: @Roles('administrativo')
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);