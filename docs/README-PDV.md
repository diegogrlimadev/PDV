# PDV: Guia de Funcionalidades, Fluxos e Modelo de Dados

Este documento reúne o escopo essencial de um PDV para uma loja, os fluxos que precisam ser implementados e o modelo de dados com seus relacionamentos.

---

## 1. Escopo

### 1.1 Dentro do escopo (MVP)

- Autenticação e perfis de usuário
- Cadastro de categorias e produtos
- Controle de caixa (abertura, fechamento, sangria, suprimento)
- Venda (carrinho, itens, descontos, cancelamentos)
- Pagamentos (dinheiro, PIX, cartão)
- Controle de estoque por movimentações
- Impressão de cupom
- Emissão fiscal (NFC-e), por integração com API de terceiros
- Relatórios básicos
- Auditoria de ações sensíveis

### 1.2 Fora do escopo (fase 2)

- Clientes e programa de fidelidade
- Promoções automáticas
- Compras e fornecedores
- Contas a pagar e a receber (crediário)
- Comandas e mesas
- Multiloja
- Integrações com e-commerce, delivery e ERP
- Dashboards em tempo real

---

## 2. Perfis e permissões

| Ação | OPERADOR | GERENTE | ADMIN |
|---|---|---|---|
| Abrir e fechar caixa | Sim | Sim | Sim |
| Vender e receber pagamento | Sim | Sim | Sim |
| Cancelar item antes de finalizar | Sim | Sim | Sim |
| Dar desconto até o limite do perfil | Sim | Sim | Sim |
| Dar desconto acima do limite | Com autorização do gerente | Sim | Sim |
| Cancelar venda finalizada | Não | Com autorização | Sim |
| Sangria e suprimento | Não | Sim | Sim |
| Cadastrar e alterar produtos | Não | Sim | Sim |
| Ajustar estoque | Não | Sim | Sim |
| Cadastrar usuários | Não | Não | Sim |
| Configurar loja, terminais e fiscal | Não | Não | Sim |
| Consultar relatórios | Não | Sim | Sim |

---

## 3. Funcionalidades e regras

### 3.1 Autenticação

- Login com e-mail e senha. A senha é guardada como hash (BCrypt ou Argon2).
- Login rápido no caixa por PIN, vinculado ao terminal autorizado.
- Access token de curta duração e refresh token.
- Bloqueio temporário após várias tentativas erradas.
- Recuperação de senha por link com validade.
- Usuário não se cadastra sozinho: o administrador cria ou convida.

### 3.2 Cadastro de produtos

- Código interno, EAN (único por loja), descrição, unidade, categoria.
- Preço de custo e preço de venda.
- Dados fiscais: NCM, CEST (quando houver), situação tributária e alíquota.
- Produto inativo não aparece para venda, mas mantém o histórico.
- Alterar o preço não altera vendas já finalizadas.

### 3.3 Controle de caixa

- Caixa só é aberto por um operador em um terminal, com fundo de troco inicial.
- Sem caixa aberto, não há venda.
- Sangria e suprimento exigem valor e motivo, e ficam registrados.
- No fechamento, o sistema calcula:
  - valor esperado = fundo inicial + vendas em dinheiro + suprimentos − sangrias
  - diferença = valor contado − valor esperado
- A diferença é registrada, nunca apagada.

### 3.4 Venda

- Busca por código de barras, código interno ou descrição.
- Quantidade inteira ou fracionada, conforme a unidade do produto.
- O preço e os impostos são copiados para o item no momento da venda.
- Descontos por item ou no total, dentro do limite do perfil.
- Itens podem ser removidos antes da finalização.
- A venda é finalizada em uma única transação:
  - grava a venda, os itens e os pagamentos
  - dá baixa no estoque
  - atualiza o caixa
- Reenvios usam `idempotency_key` para não duplicar a venda.

### 3.5 Pagamentos

- Formas: dinheiro, PIX, cartão de débito e cartão de crédito.
- Pagamento misto: uma venda pode ter várias formas.
- Dinheiro calcula troco. O troco não entra como pagamento.
- PIX gera cobrança com identificador (txid) e aguarda confirmação.
- Cartão usa o TEF da maquininha ou a integração do adquirente.
- Estorno de pagamento fica registrado e segue as regras do adquirente.
- A soma dos pagamentos aprovados precisa ser igual ao total da venda para finalizar.

### 3.6 Estoque

- Saldo é a soma das movimentações.
- Tipos de movimentação: entrada, saída por venda, devolução, ajuste e inventário.
- Ajuste exige motivo e usuário.
- Venda sem saldo pode ser bloqueada ou permitida, conforme configuração da loja.
- Alerta de estoque mínimo.

### 3.7 Fiscal (NFC-e)

- Após a venda, o sistema gera o documento fiscal com status `PENDENTE`.
- A emissão é enviada à SEFAZ, por integração com API de terceiros ou comunicação direta.
- Status possíveis: `AUTORIZADA`, `REJEITADA`, `CONTINGENCIA` e `CANCELADA`.
- Se a SEFAZ estiver indisponível, a venda continua e a nota fica em contingência para reenvio.
- O cancelamento segue o prazo e as regras da SEFAZ do estado.
- Impostos e códigos fiscais devem ser validados com contador.

### 3.8 Relatórios

- Vendas por período, por caixa e por operador.
- Vendas por forma de pagamento.
- Produtos mais vendidos.
- Movimentação de estoque.
- Fechamentos de caixa com diferenças.

### 3.9 Auditoria

Registrar, no mínimo:

- cancelamento de venda ou de item
- desconto acima do limite
- sangria e suprimento
- ajuste de estoque
- alteração de preço
- login e tentativa de login falha
- alteração de usuário e de permissão

---

## 4. Fluxos

### 4.1 Venda completa

```mermaid
flowchart TD
  A[Operador faz login] --> B{Caixa aberto?}
  B -- Não --> C[Abrir caixa com fundo inicial]
  C --> D[Nova venda]
  B -- Sim --> D
  D --> E[Bipar ou buscar produto]
  E --> F{Produto encontrado?}
  F -- Não --> E
  F -- Sim --> G[Adicionar item com preço copiado]
  G --> H{Mais itens?}
  H -- Sim --> E
  H -- Não --> I[Aplicar desconto, se permitido]
  I --> J[Informar formas de pagamento]
  J --> K{Pago cobre o total?}
  K -- Não --> J
  K -- Sim --> L[Finalizar venda em transação]
  L --> M[Baixar estoque]
  M --> N[Enfileirar emissão fiscal]
  N --> O[Imprimir cupom]
  O --> D
```

### 4.2 Fechamento de caixa

```mermaid
flowchart LR
  A[Abrir caixa] --> B[Vendas e movimentos]
  B --> C[Sangria ou suprimento, se houver]
  C --> B
  B --> D[Solicitar fechamento]
  D --> E[Calcular valor esperado]
  E --> F[Operador informa valor contado]
  F --> G[Calcular e registrar diferença]
  G --> H[Caixa fechado]
```

### 4.3 Estados da venda

```mermaid
stateDiagram-v2
  [*] --> ABERTA
  ABERTA --> FINALIZADA: pagamento cobre o total
  ABERTA --> CANCELADA: cancelada antes de finalizar
  FINALIZADA --> CANCELADA: cancelamento autorizado
  FINALIZADA --> [*]
  CANCELADA --> [*]
```

### 4.4 Cancelamento de venda finalizada

```mermaid
flowchart TD
  A[Solicitar cancelamento] --> B{Perfil permite?}
  B -- Não --> C[Solicitar autorização do gerente]
  C --> D{Autorizado?}
  D -- Não --> X[Operação negada]
  D -- Sim --> B2[Continuar]
  B -- Sim --> B2
  B2 --> E[Informar motivo]
  E --> F[Estornar pagamentos]
  F --> G[Devolver estoque]
  G --> H[Cancelar NFC-e, se autorizada]
  H --> I[Marcar venda como CANCELADA]
  I --> J[Registrar auditoria]
```

---

## 5. Modelo de dados

### 5.1 Diagrama de relacionamentos

```mermaid
erDiagram
  TENANT ||--o{ USUARIO : possui
  TENANT ||--o{ TERMINAL : possui
  TENANT ||--o{ PRODUTO : possui
  CATEGORIA ||--o{ PRODUTO : agrupa
  TERMINAL ||--o{ CAIXA : abre
  USUARIO ||--o{ CAIXA : opera
  CAIXA ||--o{ VENDA : registra
  CAIXA ||--o{ MOVIMENTO_CAIXA : tem
  USUARIO ||--o{ VENDA : realiza
  VENDA ||--|{ VENDA_ITEM : contem
  VENDA ||--|{ PAGAMENTO : recebe
  VENDA ||--o| DOCUMENTO_FISCAL : gera
  PRODUTO ||--o{ VENDA_ITEM : vendido_em
  PRODUTO ||--o{ ESTOQUE_MOVIMENTACAO : movimenta
  VENDA ||--o{ ESTOQUE_MOVIMENTACAO : origina
  USUARIO ||--o{ AUDITORIA : executa
```

### 5.2 Tabelas

**tenant**: loja ou empresa cliente.
- `id`, `cnpj` (único), `razao_social`, `nome_fantasia`, `regime_tributario`, `ativo`

**usuario**: operadores, gerentes e administradores.
- `id`, `tenant_id`, `nome`, `email` (único por tenant), `senha_hash`, `pin_hash`, `perfil` (OPERADOR, GERENTE, ADMIN), `ativo`

**terminal**: caixa físico autorizado.
- `id`, `tenant_id`, `nome`, `identificador`, `ativo`

**categoria**
- `id`, `tenant_id`, `nome`

**produto**
- `id`, `tenant_id`, `categoria_id`, `codigo_interno`, `ean` (único por tenant), `descricao`, `unidade`, `preco_custo`, `preco_venda`, `ncm`, `cest`, `situacao_tributaria`, `aliquota_icms`, `ativo`

**caixa**: sessão de turno em um terminal.
- `id`, `tenant_id`, `terminal_id`, `usuario_abertura_id`, `status` (ABERTO, FECHADO), `fundo_inicial`, `valor_esperado`, `valor_contado`, `diferenca`, `aberto_em`, `fechado_em`

**movimento_caixa**: sangria e suprimento.
- `id`, `caixa_id`, `tipo` (SANGRIA, SUPRIMENTO), `valor`, `motivo`, `usuario_id`, `criado_em`

**venda**
- `id`, `tenant_id`, `caixa_id`, `usuario_id`, `numero` (único por caixa), `status` (ABERTA, FINALIZADA, CANCELADA), `subtotal`, `desconto_total`, `total`, `idempotency_key` (único), `finalizada_em`, `cancelada_em`, `cancelada_por`, `motivo_cancelamento`

**venda_item**
- `id`, `venda_id`, `produto_id`, `quantidade`, `preco_unitario`, `desconto`, `total`, `ncm` e `aliquota_icms` (cópias do momento da venda), `cancelado`

**pagamento**
- `id`, `venda_id`, `forma` (DINHEIRO, PIX, CARTAO_DEBITO, CARTAO_CREDITO), `valor`, `troco`, `status` (PENDENTE, APROVADO, NEGADO, ESTORNADO), `nsu`, `txid_pix`, `criado_em`

**estoque_movimentacao**
- `id`, `tenant_id`, `produto_id`, `tipo` (ENTRADA, SAIDA_VENDA, DEVOLUCAO, AJUSTE, INVENTARIO), `quantidade` (sempre positiva), `venda_id` (nulo quando não vem de venda), `usuario_id`, `motivo`, `criado_em`

**documento_fiscal**: NFC-e vinculada a uma venda.
- `id`, `venda_id` (único), `modelo`, `serie`, `numero`, `chave_acesso`, `status` (PENDENTE, AUTORIZADA, REJEITADA, CONTINGENCIA, CANCELADA), `protocolo`, `xml`, `cancelado_em`

**auditoria**
- `id`, `tenant_id`, `usuario_id`, `acao`, `entidade`, `entidade_id`, `dados` (JSON com valores antes e depois), `criado_em`

---

## 6. Regras de negócio obrigatórias

1. **Dinheiro é `DECIMAL(10,2)` no banco e `BigDecimal` no Java.** Nunca use `double`.
2. **Venda finalizada não é editada.** Só pode ser cancelada, com motivo e auditoria.
3. **Pagamentos cobrem o total** antes de a venda ser finalizada.
4. **Estoque não é alterado direto.** Toda mudança vira uma movimentação.
5. **Preço e imposto são copiados para o item.** Mudanças futuras não alteram o histórico.
6. **Sem caixa aberto, não há venda.**
7. **Diferença de caixa é registrada**, nunca apagada.
8. **Toda ação sensível gera auditoria.**
9. **Reenvio não duplica venda**, graças à `idempotency_key`.
10. **Toda consulta filtra por `tenant_id`**, mesmo em instalação local, para facilitar uma futura versão em nuvem.

---

## 7. Índices sugeridos

- `produto(tenant_id, ean)`: único
- `produto(tenant_id, descricao)`: busca no caixa
- `venda(caixa_id, numero)`: único
- `venda(tenant_id, status, finalizada_em)`: relatórios
- `venda(idempotency_key)`: único
- `venda_item(venda_id)`
- `pagamento(venda_id)`
- `estoque_movimentacao(produto_id, criado_em)`: cálculo de saldo
- `caixa(terminal_id, status)`
- `auditoria(tenant_id, criado_em)`

---

## 8. Infraestrutura de implantação

- Sistema operacional: Ubuntu LTS
- Java 21, PostgreSQL e backend Spring Boot em Docker Compose
- Reverse proxy com HTTPS (Caddy ou Nginx com Let's Encrypt)
- PostgreSQL acessível só dentro da rede Docker, sem porta pública
- Acesso SSH somente por chave, com firewall liberando apenas 22, 80 e 443
- Backup diário do banco, copiado para fora do servidor
- Atualizações de segurança automáticas
- Limite de memória por container, para caber nos 4 GB

---

## 9. Ordem de implementação

- [ ] Autenticação e perfis
- [ ] Cadastro de categorias e produtos
- [ ] Caixa: abertura, sangria, suprimento e fechamento
- [ ] Venda com itens, descontos e cancelamento de item
- [ ] Pagamento em dinheiro
- [ ] Finalização transacional com baixa de estoque
- [ ] Impressão de cupom
- [ ] Ajuste e inventário de estoque
- [ ] PIX
- [ ] Cartão via TEF ou adquirente
- [ ] NFC-e e contingência
- [ ] Cancelamento de venda finalizada
- [ ] Relatórios básicos
- [ ] Auditoria em todas as ações sensíveis
- [ ] Modo offline com fila de sincronização

---

## 10. Glossário

- **SKU**: código interno de um produto.
- **EAN**: código de barras do produto.
- **NCM**: classificação fiscal do produto.
- **CEST**: código de substituição tributária, quando aplicável.
- **CST e CSOSN**: situação tributária do item.
- **NFC-e**: nota fiscal de consumidor eletrônica.
- **SEFAZ**: secretaria da Fazenda estadual, que autoriza a nota.
- **TEF**: transferência eletrônica de fundos, usada na comunicação com a maquininha.
- **PIX**: pagamento instantâneo, com cobrança identificada por txid.
- **Sangria**: retirada de dinheiro do caixa.
- **Suprimento**: entrada de dinheiro no caixa.
- **Fundo de troco**: valor inicial em dinheiro do caixa.
- **Contingência**: modo de emissão quando a SEFAZ está indisponível.
- **Idempotência**: garantia de que a mesma operação, reenviada, produz o mesmo resultado.

---

*Este documento é um guia de estudo e desenvolvimento. Regras fiscais, tributárias e de meios de pagamento mudam com frequência e devem ser confirmadas com contador e com os provedores utilizados.*
