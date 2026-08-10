import { ALL_PERMISSIONS, Permission } from './permissions';

/**
 * Papéis (roles) do sistema. Um usuário pode acumular mais de um papel;
 * suas permissões efetivas são a união das permissões de todos eles.
 */
export enum Role {
  /** Acesso total, incluindo gestão de usuários e estornos. */
  ADMIN = 'ADMIN',
  /** Opera o dia a dia: cadastra viagens, reservas e listas de embarque. */
  OPERADOR = 'OPERADOR',
  /** Conduz a viagem: consulta a lista e registra o embarque dos passageiros. */
  MOTORISTA = 'MOTORISTA',
  /** Cliente final: consulta as próprias viagens, reservas e pagamentos. */
  PASSAGEIRO = 'PASSAGEIRO',
}

export const ALL_ROLES: readonly Role[] = Object.freeze(Object.values(Role));

export const ROLE_DESCRIPTIONS: Readonly<Record<Role, string>> = Object.freeze({
  [Role.ADMIN]: 'Administrador do sistema',
  [Role.OPERADOR]: 'Operador de viagens e embarques',
  [Role.MOTORISTA]: 'Motorista responsável pela viagem',
  [Role.PASSAGEIRO]: 'Passageiro (cliente)',
});

/**
 * Matriz papel → permissões.
 *
 * IMPORTANTE: esta matriz é o ponto de partida usado pelo seed do banco. Em
 * tempo de execução quem manda é o que está gravado nas tabelas de RBAC, para
 * que um administrador possa ajustar permissões sem novo deploy.
 */
export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = Object.freeze({
  [Role.ADMIN]: ALL_PERMISSIONS,

  [Role.OPERADOR]: Object.freeze([
    Permission.USER_READ,

    Permission.VEHICLE_READ,
    Permission.VEHICLE_WRITE,

    Permission.TRIP_READ,
    Permission.TRIP_WRITE,
    Permission.TRIP_CANCEL,

    Permission.PASSENGER_READ,
    Permission.PASSENGER_WRITE,

    Permission.BOOKING_READ,
    Permission.BOOKING_WRITE,
    Permission.BOOKING_CANCEL,

    Permission.BOARDING_READ,
    Permission.BOARDING_CHECKIN,
    Permission.BOARDING_MANAGE,

    Permission.PAYMENT_READ,
    Permission.PAYMENT_WRITE,

    Permission.AUDIT_READ,
  ]),

  [Role.MOTORISTA]: Object.freeze([
    Permission.VEHICLE_READ,
    Permission.TRIP_READ,
    Permission.PASSENGER_READ,
    Permission.BOARDING_READ,
    Permission.BOARDING_CHECKIN,
  ]),

  /**
   * O passageiro enxerga apenas os próprios dados. A permissão libera o tipo de
   * recurso; a restrição "só os meus" é responsabilidade da camada de serviço
   * (ownership), não do RBAC — ver `docs/` e os serviços de cada módulo.
   */
  [Role.PASSAGEIRO]: Object.freeze([
    Permission.TRIP_READ,
    Permission.BOOKING_READ,
    Permission.BOOKING_CANCEL,
    Permission.PAYMENT_READ,
  ]),
});
