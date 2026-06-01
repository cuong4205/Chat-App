CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
SELECT 'CREATE DATABASE user_service_db'
  WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname='user_service_db')\gexec
SELECT 'CREATE DATABASE message_service_db'
  WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname='message_service_db')\gexec
\connect user_service_db
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
\connect message_service_db
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
