-- Usuários do sistema (tabela "usuario" do README do PDV).
-- O nome é "users" porque "user" é palavra reservada no PostgreSQL.
CREATE TABLE users (
    id                    UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    name                  VARCHAR(100)  NOT NULL,
    email                 VARCHAR(255)  NOT NULL,
    -- Nulos enquanto o convidado não definir senha e PIN
    password_hash         VARCHAR(255),
    pin_hash              VARCHAR(255),
    role                  VARCHAR(20)   NOT NULL,
    receives_commission   BOOLEAN       NOT NULL DEFAULT FALSE,
    commission_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
    active                BOOLEAN       NOT NULL DEFAULT TRUE,

    CONSTRAINT ck_users_role
        CHECK (role IN ('OPERATOR', 'MANAGER', 'ADMIN')),
    CONSTRAINT ck_users_commission_percentage
        CHECK (commission_percentage BETWEEN 0 AND 100)
);

-- E-mail único, sem diferenciar maiúsculas de minúsculas
CREATE UNIQUE INDEX uk_users_email ON users (LOWER(email));
