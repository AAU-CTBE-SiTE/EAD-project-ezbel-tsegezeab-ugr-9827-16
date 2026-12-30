-- Creates one logical PostgreSQL database per StayEase domain microservice.
-- Executed automatically only on initial empty Docker volume creation.
SELECT 'CREATE DATABASE stayease_auth'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'stayease_auth')\gexec

SELECT 'CREATE DATABASE stayease_hotel'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'stayease_hotel')\gexec

SELECT 'CREATE DATABASE stayease_reservation'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'stayease_reservation')\gexec
