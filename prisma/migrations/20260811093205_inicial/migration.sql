-- CreateEnum
CREATE TYPE "Perfil" AS ENUM ('ADM', 'MOTORISTA');

-- CreateEnum
CREATE TYPE "SituacaoViagem" AS ENUM ('PLANEJADA', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "SituacaoPagamento" AS ENUM ('PENDENTE', 'PAGO');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "perfil" "Perfil" NOT NULL DEFAULT 'MOTORISTA',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "veiculos" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "placa" TEXT NOT NULL,
    "capacidade" INTEGER NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "veiculos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pontos_embarque" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pontos_embarque_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "viagens" (
    "id" TEXT NOT NULL,
    "saidaEm" TIMESTAMP(3) NOT NULL,
    "veiculoId" TEXT NOT NULL,
    "motoristaId" TEXT NOT NULL,
    "situacao" "SituacaoViagem" NOT NULL DEFAULT 'PLANEJADA',
    "observacao" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "viagens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "passageiros_viagem" (
    "id" TEXT NOT NULL,
    "viagemId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "documento" TEXT,
    "pontoEmbarqueId" TEXT,
    "valorCentavos" INTEGER,
    "situacaoPagamento" "SituacaoPagamento" NOT NULL DEFAULT 'PENDENTE',
    "pagamentoMarcadoPorId" TEXT,
    "pagamentoMarcadoEm" TIMESTAMP(3),
    "embarcou" BOOLEAN NOT NULL DEFAULT false,
    "embarcadoEm" TIMESTAMP(3),
    "embarcadoPorId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "passageiros_viagem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "veiculos_placa_key" ON "veiculos"("placa");

-- CreateIndex
CREATE UNIQUE INDEX "pontos_embarque_nome_key" ON "pontos_embarque"("nome");

-- CreateIndex
CREATE INDEX "viagens_saidaEm_idx" ON "viagens"("saidaEm");

-- CreateIndex
CREATE INDEX "viagens_motoristaId_idx" ON "viagens"("motoristaId");

-- CreateIndex
CREATE INDEX "passageiros_viagem_viagemId_idx" ON "passageiros_viagem"("viagemId");

-- AddForeignKey
ALTER TABLE "viagens" ADD CONSTRAINT "viagens_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "veiculos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viagens" ADD CONSTRAINT "viagens_motoristaId_fkey" FOREIGN KEY ("motoristaId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passageiros_viagem" ADD CONSTRAINT "passageiros_viagem_viagemId_fkey" FOREIGN KEY ("viagemId") REFERENCES "viagens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passageiros_viagem" ADD CONSTRAINT "passageiros_viagem_pontoEmbarqueId_fkey" FOREIGN KEY ("pontoEmbarqueId") REFERENCES "pontos_embarque"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passageiros_viagem" ADD CONSTRAINT "passageiros_viagem_embarcadoPorId_fkey" FOREIGN KEY ("embarcadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passageiros_viagem" ADD CONSTRAINT "passageiros_viagem_pagamentoMarcadoPorId_fkey" FOREIGN KEY ("pagamentoMarcadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
