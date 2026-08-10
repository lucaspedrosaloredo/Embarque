/**
 * Catálogo de permissões do sistema.
 *
 * Esta é a fonte única de verdade sobre "o que pode ser feito" no Embarque.
 * O backend usa estes valores para proteger rotas (guards) e o frontend usa os
 * mesmos valores para esconder/desabilitar ações — garantindo que as duas
 * camadas nunca divirjam sobre o significado de uma permissão.
 *
 * Convenção do valor: `<recurso>:<ação>`.
 */
export enum Permission {
  // Usuários e controle de acesso
  USER_READ = 'user:read',
  USER_WRITE = 'user:write',
  ROLE_ASSIGN = 'role:assign',

  // Veículos (jardineiras, ônibus, vans)
  VEHICLE_READ = 'vehicle:read',
  VEHICLE_WRITE = 'vehicle:write',

  // Viagens
  TRIP_READ = 'trip:read',
  TRIP_WRITE = 'trip:write',
  TRIP_CANCEL = 'trip:cancel',

  // Passageiros
  PASSENGER_READ = 'passenger:read',
  PASSENGER_WRITE = 'passenger:write',

  // Reservas
  BOOKING_READ = 'booking:read',
  BOOKING_WRITE = 'booking:write',
  BOOKING_CANCEL = 'booking:cancel',

  // Listas de embarque
  BOARDING_READ = 'boarding:read',
  BOARDING_CHECKIN = 'boarding:checkin',
  BOARDING_MANAGE = 'boarding:manage',

  // Pagamentos
  PAYMENT_READ = 'payment:read',
  PAYMENT_WRITE = 'payment:write',
  PAYMENT_REFUND = 'payment:refund',

  // Histórico / auditoria
  AUDIT_READ = 'audit:read',
}

/** Todas as permissões existentes, útil para seed e para o papel de administrador. */
export const ALL_PERMISSIONS: readonly Permission[] = Object.freeze(Object.values(Permission));

/** Descrições legíveis, exibidas em telas de administração de papéis. */
export const PERMISSION_DESCRIPTIONS: Readonly<Record<Permission, string>> = Object.freeze({
  [Permission.USER_READ]: 'Visualizar usuários',
  [Permission.USER_WRITE]: 'Criar e editar usuários',
  [Permission.ROLE_ASSIGN]: 'Atribuir papéis a usuários',

  [Permission.VEHICLE_READ]: 'Visualizar veículos',
  [Permission.VEHICLE_WRITE]: 'Criar e editar veículos',

  [Permission.TRIP_READ]: 'Visualizar viagens',
  [Permission.TRIP_WRITE]: 'Criar e editar viagens',
  [Permission.TRIP_CANCEL]: 'Cancelar viagens',

  [Permission.PASSENGER_READ]: 'Visualizar passageiros',
  [Permission.PASSENGER_WRITE]: 'Criar e editar passageiros',

  [Permission.BOOKING_READ]: 'Visualizar reservas',
  [Permission.BOOKING_WRITE]: 'Criar e editar reservas',
  [Permission.BOOKING_CANCEL]: 'Cancelar reservas',

  [Permission.BOARDING_READ]: 'Visualizar listas de embarque',
  [Permission.BOARDING_CHECKIN]: 'Registrar embarque de passageiros',
  [Permission.BOARDING_MANAGE]: 'Gerar e fechar listas de embarque',

  [Permission.PAYMENT_READ]: 'Visualizar pagamentos',
  [Permission.PAYMENT_WRITE]: 'Registrar e confirmar pagamentos',
  [Permission.PAYMENT_REFUND]: 'Estornar pagamentos',

  [Permission.AUDIT_READ]: 'Consultar histórico e auditoria',
});
