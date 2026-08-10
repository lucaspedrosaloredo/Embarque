import { ALL_PERMISSIONS, PERMISSION_DESCRIPTIONS, Permission } from './permissions';
import { ALL_ROLES, ROLE_PERMISSIONS, Role } from './roles';
import {
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  isPermission,
  isRole,
  permissionsForRoles,
} from './check';

describe('matriz de RBAC', () => {
  it('concede todas as permissões ao ADMIN', () => {
    expect([...ROLE_PERMISSIONS[Role.ADMIN]].sort()).toEqual([...ALL_PERMISSIONS].sort());
  });

  it('define permissões para todos os papéis', () => {
    for (const role of ALL_ROLES) {
      expect(ROLE_PERMISSIONS[role]).toBeDefined();
    }
  });

  it('usa apenas permissões do catálogo', () => {
    for (const role of ALL_ROLES) {
      for (const permission of ROLE_PERMISSIONS[role]) {
        expect(isPermission(permission)).toBe(true);
      }
    }
  });

  it('não repete permissões dentro de um mesmo papel', () => {
    for (const role of ALL_ROLES) {
      const permissions = ROLE_PERMISSIONS[role];
      expect(new Set(permissions).size).toBe(permissions.length);
    }
  });

  it('descreve todas as permissões do catálogo', () => {
    for (const permission of ALL_PERMISSIONS) {
      expect(PERMISSION_DESCRIPTIONS[permission]).toBeTruthy();
    }
  });
});

describe('limites de privilégio por papel', () => {
  it('não deixa o MOTORISTA alterar viagens nem mexer em pagamentos', () => {
    const motorista = ROLE_PERMISSIONS[Role.MOTORISTA];
    expect(motorista).not.toContain(Permission.TRIP_WRITE);
    expect(motorista).not.toContain(Permission.TRIP_CANCEL);
    expect(motorista).not.toContain(Permission.PAYMENT_READ);
    expect(motorista).not.toContain(Permission.PAYMENT_WRITE);
  });

  it('deixa o MOTORISTA registrar embarque', () => {
    expect(ROLE_PERMISSIONS[Role.MOTORISTA]).toContain(Permission.BOARDING_CHECKIN);
  });

  it('não expõe dados de terceiros nem auditoria ao PASSAGEIRO', () => {
    const passageiro = ROLE_PERMISSIONS[Role.PASSAGEIRO];
    expect(passageiro).not.toContain(Permission.PASSENGER_READ);
    expect(passageiro).not.toContain(Permission.USER_READ);
    expect(passageiro).not.toContain(Permission.AUDIT_READ);
    expect(passageiro).not.toContain(Permission.BOARDING_READ);
  });

  it('reserva estorno e gestão de acesso apenas ao ADMIN', () => {
    const exclusivas = [Permission.PAYMENT_REFUND, Permission.USER_WRITE, Permission.ROLE_ASSIGN];
    for (const role of ALL_ROLES) {
      if (role === Role.ADMIN) continue;
      for (const permission of exclusivas) {
        expect(ROLE_PERMISSIONS[role]).not.toContain(permission);
      }
    }
  });
});

describe('permissionsForRoles', () => {
  it('une as permissões de vários papéis sem duplicar', () => {
    const permissions = permissionsForRoles([Role.MOTORISTA, Role.PASSAGEIRO]);
    expect(new Set(permissions).size).toBe(permissions.length);
    expect(permissions).toContain(Permission.BOARDING_CHECKIN);
    expect(permissions).toContain(Permission.PAYMENT_READ);
  });

  it('devolve lista vazia quando não há papéis', () => {
    expect(permissionsForRoles([])).toEqual([]);
  });
});

describe('helpers de checagem', () => {
  const granted = [Permission.TRIP_READ, Permission.BOARDING_CHECKIN];

  it('hasPermission encontra a permissão concedida', () => {
    expect(hasPermission(granted, Permission.TRIP_READ)).toBe(true);
    expect(hasPermission(granted, Permission.TRIP_WRITE)).toBe(false);
  });

  it('hasAllPermissions exige todas', () => {
    expect(hasAllPermissions(granted, [Permission.TRIP_READ, Permission.BOARDING_CHECKIN])).toBe(
      true,
    );
    expect(hasAllPermissions(granted, [Permission.TRIP_READ, Permission.TRIP_WRITE])).toBe(false);
  });

  it('hasAnyPermission exige pelo menos uma', () => {
    expect(hasAnyPermission(granted, [Permission.TRIP_WRITE, Permission.TRIP_READ])).toBe(true);
    expect(hasAnyPermission(granted, [Permission.TRIP_WRITE])).toBe(false);
  });

  it('trata lista vazia de exigências como liberada', () => {
    expect(hasAllPermissions([], [])).toBe(true);
    expect(hasAnyPermission([], [])).toBe(true);
  });

  it('type guards rejeitam valores desconhecidos', () => {
    expect(isRole('ADMIN')).toBe(true);
    expect(isRole('SUPER_ADMIN')).toBe(false);
    expect(isRole(null)).toBe(false);
    expect(isPermission('trip:read')).toBe(true);
    expect(isPermission('trip:destroy')).toBe(false);
    expect(isPermission(42)).toBe(false);
  });
});
