import { afterEach, describe, expect, it, vi } from 'vitest';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertDatabaseAllowed, assertNotProduction, isProductionDatabase, loadEnvFile } from './env';

const DEV_DB = 'vintagitozzz_dev';
const STAGING_DB = 'vintagitozzz_staging';
const TEST_DB = 'vintagitozzz_test';
const PROD_DB = 'vintagitozzz_prod';

afterEach(() => vi.unstubAllEnvs());

describe('assertDatabaseAllowed (migrate, seed y admin:create)', () => {
  it('permite las bases de dev, staging y test sin ALLOW_PRODUCTION_DB', () => {
    for (const dbName of [DEV_DB, STAGING_DB, TEST_DB]) {
      expect(() => assertDatabaseAllowed(dbName)).not.toThrow();
    }
  });

  it('bloquea una base de producción sin ALLOW_PRODUCTION_DB e indica cómo habilitarla', () => {
    vi.stubEnv('ALLOW_PRODUCTION_DB', undefined);
    expect(() => assertDatabaseAllowed(PROD_DB)).toThrow(/bloqueada.*ALLOW_PRODUCTION_DB/);
    expect(() => assertDatabaseAllowed('vintagitozzz')).toThrow(/bloqueada/);
  });

  it('permite una base de producción si ALLOW_PRODUCTION_DB es igual a su nombre', () => {
    vi.stubEnv('ALLOW_PRODUCTION_DB', PROD_DB);
    expect(() => assertDatabaseAllowed(PROD_DB)).not.toThrow();
  });

  it('bloquea si ALLOW_PRODUCTION_DB está vacío o no es exactamente el nombre de la base', () => {
    for (const flag of ['', 'true', '1', PROD_DB.toUpperCase(), ` ${PROD_DB}`, `${PROD_DB} `, DEV_DB]) {
      vi.stubEnv('ALLOW_PRODUCTION_DB', flag);
      expect(() => assertDatabaseAllowed(PROD_DB), `flag ${JSON.stringify(flag)}`).toThrow(/bloqueada/);
    }
  });

  it('no permite una base sin nombre aunque ALLOW_PRODUCTION_DB también esté vacío', () => {
    vi.stubEnv('ALLOW_PRODUCTION_DB', '');
    expect(() => assertDatabaseAllowed('')).toThrow(/bloqueada/);
  });

  it('bloquea también dev cuando NODE_ENV=production y no hay ALLOW_PRODUCTION_DB', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_PRODUCTION_DB', undefined);
    expect(() => assertDatabaseAllowed(DEV_DB)).toThrow(/bloqueada.*NODE_ENV=production/);
  });

  it('con NODE_ENV=production exige que ALLOW_PRODUCTION_DB nombre la base destino', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_PRODUCTION_DB', PROD_DB);
    expect(() => assertDatabaseAllowed(PROD_DB)).not.toThrow();
    expect(() => assertDatabaseAllowed(DEV_DB)).toThrow(/bloqueada/);
  });
});

describe('assertNotProduction (datos sintéticos)', () => {
  it('permite las bases de dev, staging y test', () => {
    for (const dbName of [DEV_DB, STAGING_DB, TEST_DB]) {
      expect(() => assertNotProduction(dbName)).not.toThrow();
    }
  });

  it('bloquea producción aunque ALLOW_PRODUCTION_DB sea igual al nombre de la base', () => {
    vi.stubEnv('ALLOW_PRODUCTION_DB', PROD_DB);
    expect(() => assertNotProduction(PROD_DB)).toThrow(/bloqueada.*sintéticos/);
  });

  it('bloquea dev con NODE_ENV=production aunque ALLOW_PRODUCTION_DB sea igual al nombre', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_PRODUCTION_DB', DEV_DB);
    expect(() => assertNotProduction(DEV_DB)).toThrow(/bloqueada/);
  });
});

describe('isProductionDatabase (qué carga db:seed)', () => {
  it('es falso en dev, staging y test', () => {
    for (const dbName of [DEV_DB, STAGING_DB, TEST_DB]) expect(isProductionDatabase(dbName)).toBe(false);
  });

  it('es verdadero en producción aunque ALLOW_PRODUCTION_DB la habilite', () => {
    vi.stubEnv('ALLOW_PRODUCTION_DB', PROD_DB);
    expect(isProductionDatabase(PROD_DB)).toBe(true);
  });

  it('es verdadero con NODE_ENV=production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(isProductionDatabase(DEV_DB)).toBe(true);
  });
});

describe('loadEnvFile y ALLOW_PRODUCTION_DB', () => {
  const envFileWith = (content) => {
    const file = join(tmpdir(), `vz-env-${process.pid}-${Math.random().toString(36).slice(2)}`);
    writeFileSync(file, content);
    return file;
  };

  it('rechaza el flag guardado en el archivo de entorno', () => {
    vi.stubEnv('ALLOW_PRODUCTION_DB', undefined);
    vi.stubEnv('DB_ENV_FILE', envFileWith(`ALLOW_PRODUCTION_DB=${PROD_DB}\n`));
    expect(() => loadEnvFile()).toThrow(/ALLOW_PRODUCTION_DB.*en línea/);
  });

  it('acepta el flag pasado en el comando aunque el archivo no lo traiga', () => {
    vi.stubEnv('ALLOW_PRODUCTION_DB', PROD_DB);
    vi.stubEnv('DB_ENV_FILE', envFileWith('LOG_LEVEL=info\n'));
    expect(() => loadEnvFile()).not.toThrow();
    expect(process.env.ALLOW_PRODUCTION_DB).toBe(PROD_DB);
  });
});
