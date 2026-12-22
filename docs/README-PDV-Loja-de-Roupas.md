# PDV para Loja de Roupas

Sistema de ponto de venda para loja física de roupas. Este guia descreve o que o sistema precisa fazer, os fluxos a implementar e o modelo do banco de dados.

## 1. O que muda em uma loja de roupas

Quatro características do negócio definem o projeto inteiro:

1. **O que se vende é a variação, não o produto.** "Camiseta Oversized" é o produto. "Camiseta Oversized, Preto, M" é a variação. Etiqueta, saldo e item de venda apontam sempre para a variação.
2. **Troca é rotina.** O cliente volta com a peça, leva outra e paga a diferença ou recebe um vale-troca.
3. **A venda tem vendedor.** Quem atende o cliente pode não ser quem opera o caixa, e a comissão é de quem atendeu.
4. **O estoque envelhece.** Coleções passam, tamanhos acabam e peças paradas precisam de remarcação.

### Modelo de entrega

- O sistema é vendido como produto, com uma instalação por cliente. Não é um SaaS.
- A primeira instalação atende uma loja e roda em uma VPS.
- As tabelas principais mantêm `tenant_id` para não travar uma mudança futura.

---

## 2. Escopo

### 2.1 Primeira versão

- Login, perfis e permissões
- Produtos com grade de cores e tamanhos
- Etiquetas com código de barras por variação
- Estoque por variação
- Abertura, sangria, suprimento e fechamento de caixa
- Venda com vendedor e desconto
- Pagamento em dinheiro, PIX, débito, crédito parcelado e vale-troca
- Troca de peças e emissão de vale-troca
- Comissão por vendedor
- Cupom de venda e cupom de troca
- NFC-e por API de terceiros
- Relatórios e auditoria

### 2.2 Segunda fase

- Cadastro completo de clientes e fidelidade
- Crediário próprio
- Condicional (o cliente leva peças para provar em casa)
- Promoções automáticas, como "leve 3, pague 2"
- Compras e fornecedores
- Integração do estoque com a loja virtual
- Várias lojas e transferência de peças entre elas

---

## 3. Perfis e permissões

| Ação | Operador | Gerente | Administrador |
|---|---|---|---|
| Abrir e fechar caixa | Sim | Sim | Sim |
| Vender e receber pagamento | Sim | Sim | Sim |
| Remover peça antes de finalizar | Sim | Sim | Sim |
| Dar desconto até o limite | Sim | Sim | Sim |
| Dar desconto acima do limite | Com autorização | Sim | Sim |
| Fazer troca dentro do prazo | Sim | Sim | Sim |
| Fazer troca fora do prazo | Com autorização | Sim | Sim |
| Cancelar venda finalizada | Não | Com autorização | Sim |
| Sangria e suprimento | Não | Sim | Sim |
| Cadastrar peças e mudar preços | Não | Sim | Sim |
| Ajustar estoque | Não | Sim | Sim |
| Consultar relatórios e comissões | Não | Sim | Sim |
| Cadastrar usuários | Não | Não | Sim |
| Configurar loja, terminais e fiscal | Não | Não | Sim |

O funcionário não cria a própria conta. O administrador envia o convite. Vendedor é um usuário comum marcado com `recebe_comissao`.

---

## 4. Funcionalidades e regras

### 4.1 Produtos e variações

- O produto guarda o que é comum: nome, referência, categoria, coleção, marca, composição, preço, custo e dados fiscais.
- A variação guarda o que muda: cor, tamanho, SKU e código de barras.
- Cada produto usa uma grade de tamanhos:

| Grade | Tamanhos |
|---|---|
| Letras | PP, P, M, G, GG |
| Numérica | 36, 38, 40, 42, 44 |
| Única | Único |

- Ao escolher as cores e a grade, o sistema cria todas as combinações. Três cores em cinco tamanhos geram 15 variações.
- A combinação de produto, cor e tamanho não pode se repetir.
- A variação pode ter preço próprio. Vazio significa que vale o preço do produto.
- Produto ou variação com histórico é desativado, nunca apagado.
- Exemplo de SKU: `CAM-01-PRE-M` (referência, cor e tamanho).

### 4.2 Etiquetas

- Uma etiqueta por peça física, com nome, cor, tamanho, preço e código de barras.
- O código identifica a variação, então bipar já traz cor e tamanho.
- Na entrada de mercadoria, o sistema sugere imprimir a mesma quantidade recebida.
- Depois de uma remarcação, o sistema lista as peças que precisam de etiqueta nova.

### 4.3 Estoque

- O saldo é controlado por variação.
- Toda mudança vira uma movimentação: entrada, venda, devolução, ajuste ou inventário.
- A tabela de saldo é atualizada na mesma transação da movimentação.
- O aviso de reposição também é por variação. Ter 30 camisetas não ajuda se o tamanho M acabou.
- Vender sem saldo é uma configuração da loja, bloqueada por padrão.

### 4.4 Caixa

- Não há venda sem caixa aberto.
- Sangria e suprimento exigem valor e motivo.
- `esperado = fundo inicial + dinheiro recebido (sem o troco) + suprimentos − sangrias − devoluções em dinheiro`
- `diferença = contado − esperado`
- A diferença fica registrada e não pode ser apagada.

### 4.5 Venda

- O operador bipa a etiqueta ou busca pelo nome e escolhe cor e tamanho.
- O sistema mostra o saldo de cada tamanho.
- Toda venda registra o operador e o vendedor.
- Nome da peça, cor, tamanho, preço e impostos são copiados para o item. O histórico não muda se o cadastro mudar.
- O desconto dado no total é dividido entre os itens. Sem isso, não há como saber quanto o cliente pagou por uma peça na hora da troca.
- O reenvio da mesma venda não gera duplicidade, por causa da `idempotency_key`.

### 4.6 Pagamento

- Uma venda aceita várias formas de pagamento.
- Crédito parcelado guarda o número de parcelas. O limite é uma configuração da loja.
- O troco só existe em dinheiro e fica separado do valor pago.
- O vale-troca pode ser usado em partes. O que sobra continua disponível.
- A venda só finaliza quando a soma dos pagamentos aprovados é igual ao total.

### 4.7 Troca e vale-troca

- A troca começa pelo número da venda ou pelo código do cupom de troca.
- O sistema confere o prazo e quanto de cada item ainda pode ser trocado.
- O crédito é o **valor pago pela peça**, já com descontos, e não o preço atual.
- O operador informa o motivo e o estado da peça:
  - **Boa para venda:** volta ao saldo.
  - **Com defeito:** fica registrada, mas não volta ao saldo.
- As peças que saem formam uma **venda nova**, paga com o crédito da troca. Assim, estoque, comissão e nota fiscal seguem o caminho de sempre.

| Situação | Resultado |
|---|---|
| Peças novas custam mais | O cliente paga a diferença |
| Mesmo valor | Troca sem cobrança |
| Peças novas custam menos, ou nenhuma foi levada | A sobra vira vale-troca |

- O vale-troca tem código único, saldo e validade.
- O cupom de troca não mostra o preço, porque costuma acompanhar presentes.

> Prazos legais para defeito e a nota de devolução têm regras próprias. Confirme com o contador e com um advogado antes de definir a política da loja.

### 4.8 Comissão

- `comissão = valor líquido da venda × percentual do vendedor`
- O percentual é copiado para o registro no momento da venda.
- Cancelamento e troca geram um lançamento negativo proporcional. O lançamento original não é alterado.

### 4.9 Fiscal

- A NFC-e é enviada depois da venda, por fila. Uma falha na SEFAZ não trava o caixa.
- Situações: pendente, autorizada, rejeitada, contingência e cancelada.
- NCM, CEST, CFOP, CST ou CSOSN e alíquotas devem ser validados com o contador.

### 4.10 Relatórios

- Vendas por período, hora e forma de pagamento
- Peças mais vendidas
- Vendas por tamanho e cor, para orientar a próxima compra
- Vendas e comissão por vendedor
- Tamanhos em falta
- Peças paradas há mais de 60 dias
- Trocas por motivo
- Fechamentos de caixa com diferença

### 4.11 Auditoria

Registrar quem fez, quando e os valores antes e depois em: cancelamento, desconto acima do limite, troca fora do prazo, emissão de vale-troca, sangria, suprimento, ajuste de estoque, mudança de preço, mudança de permissão e falha de login.

---

## 5. Fluxos

### 5.1 Cadastro de peça

```mermaid
flowchart TD
  A[Informar nome, referência e preço] --> B[Escolher grade de tamanhos]
  B --> C[Escolher cores]
  C --> D[Sistema cria as variações]
  D --> E[Informar quantidade por cor e tamanho]
  E --> F[Registrar entrada no estoque]
  F --> G[Imprimir etiquetas]
```

### 5.2 Venda

```mermaid
flowchart TD
  A{Caixa aberto?} -->|Não| B[Abrir caixa]
  B --> C[Nova venda]
  A -->|Sim| C
  C --> D[Escolher vendedor]
  D --> E{Tem etiqueta?}
  E -->|Sim| F[Bipar]
  E -->|Não| G[Buscar peça e escolher cor e tamanho]
  F --> H{Tem saldo?}
  G --> H
  H -->|Não| I[Mostrar outros tamanhos e cores]
  I --> E
  H -->|Sim| J[Colocar na sacola]
  J --> K{Mais peças?}
  K -->|Sim| E
  K -->|Não| L[Aplicar desconto]
  L --> M[Receber pagamentos]
  M --> N{Total pago?}
  N -->|Não| M
  N -->|Sim| O[Finalizar em uma transação]
  O --> P[Imprimir cupom]
  O --> Q[Enviar NFC-e para a fila]
```

A transação de finalização grava venda, itens, pagamentos, baixa de estoque e comissão. Se uma parte falhar, nada é gravado.

### 5.3 Troca

```mermaid
flowchart TD
  A[Buscar venda ou cupom de troca] --> B{Dentro do prazo?}
  B -->|Não| C{Gerente autoriza?}
  C -->|Não| X[Troca negada]
  C -->|Sim| D[Escolher peças que voltam]
  B -->|Sim| D
  D --> E[Informar motivo e estado da peça]
  E --> F[Calcular crédito pelo valor pago]
  F --> G{Cliente leva outra peça?}
  G -->|Não| H[Emitir vale-troca]
  G -->|Sim| I[Criar venda nova com o crédito]
  I --> J{Comparar valores}
  J -->|Falta| K[Cliente paga a diferença]
  J -->|Igual| L[Concluir]
  J -->|Sobra| M[Emitir vale com a sobra]
  K --> L
  M --> L
  H --> L
  L --> N[Atualizar estoque, comissão e auditoria]
```

### 5.4 Cancelamento de venda

```mermaid
flowchart TD
  A[Pedir cancelamento] --> B{Venda já teve troca?}
  B -->|Sim| X[Bloquear e orientar]
  B -->|Não| C{Tem permissão ou autorização?}
  C -->|Não| Y[Negar]
  C -->|Sim| D[Informar motivo]
  D --> E[Estornar pagamentos]
  E --> F[Devolver peças ao estoque]
  F --> G[Estornar comissão]
  G --> H[Solicitar cancelamento da NFC-e]
  H --> I[Marcar como cancelada e auditar]
```

### 5.5 Situações da venda

```mermaid
stateDiagram-v2
  [*] --> ABERTA
  ABERTA --> FINALIZADA: total pago
  ABERTA --> DESCARTADA: sacola abandonada
  FINALIZADA --> CANCELADA: cancelamento autorizado
  FINALIZADA --> [*]
  DESCARTADA --> [*]
  CANCELADA --> [*]
```

A troca não muda a situação da venda original. Ela fica registrada nas tabelas de troca.

---

## 6. Banco de dados

### 6.1 Produtos e estoque

```mermaid
erDiagram
  CATEGORIA ||--o{ PRODUTO : agrupa
  COLECAO |o--o{ PRODUTO : reune
  GRADE ||--|{ TAMANHO : contem
  GRADE ||--o{ PRODUTO : define
  PRODUTO ||--|{ PRODUTO_VARIACAO : possui
  PRODUTO ||--o{ PRODUTO_FOTO : mostra
  COR ||--o{ PRODUTO_VARIACAO : colore
  COR |o--o{ PRODUTO_FOTO : identifica
  TAMANHO ||--o{ PRODUTO_VARIACAO : mede
  PRODUTO_VARIACAO ||--|| SALDO_ESTOQUE : tem
  PRODUTO_VARIACAO ||--o{ ESTOQUE_MOVIMENTACAO : movimenta
```

### 6.2 Caixa e venda

```mermaid
erDiagram
  TERMINAL ||--o{ CAIXA : abre
  USUARIO ||--o{ CAIXA : opera
  CAIXA ||--o{ MOVIMENTO_CAIXA : registra
  CAIXA ||--o{ VENDA : recebe
  USUARIO ||--o{ VENDA : atende
  CLIENTE |o--o{ VENDA : compra
  VENDA ||--|{ VENDA_ITEM : contem
  PRODUTO_VARIACAO ||--o{ VENDA_ITEM : vendida_em
  VENDA ||--o{ PAGAMENTO : paga_com
  VENDA ||--o| DOCUMENTO_FISCAL : gera
  VENDA ||--o{ COMISSAO : rende
```

### 6.3 Troca e vale-troca

```mermaid
erDiagram
  VENDA ||--o{ TROCA : origina
  TROCA ||--|{ TROCA_ITEM : devolve
  VENDA_ITEM ||--o{ TROCA_ITEM : refere
  TROCA |o--o| VENDA : gera_venda_nova
  TROCA ||--o| VALE_TROCA : emite
  VALE_TROCA ||--o{ VALE_TROCA_USO : consome
  PAGAMENTO ||--o| VALE_TROCA_USO : utiliza
```

### 6.4 Tabelas

PK é chave primária e FK é chave estrangeira. Todas as PKs são UUID. Valores em dinheiro usam `DECIMAL(10,2)`.

#### Loja e acesso

| Tabela | Campos |
|---|---|
| `tenant` | id, cnpj (único), razao_social, nome_fantasia, regime_tributario, ativo |
| `configuracao` | tenant_id (PK, FK), desconto_maximo, prazo_troca_dias, validade_vale_dias, max_parcelas, permite_venda_sem_saldo |
| `usuario` | id, tenant_id (FK), nome, email, senha_hash, pin_hash, perfil, recebe_comissao, percentual_comissao, ativo |
| `terminal` | id, tenant_id (FK), nome, identificador, ativo |

#### Produtos

| Tabela | Campos |
|---|---|
| `categoria` | id, tenant_id (FK), nome |
| `colecao` | id, tenant_id (FK), nome, inicio, fim |
| `grade` | id, tenant_id (FK), nome |
| `tamanho` | id, grade_id (FK), nome, ordem |
| `cor` | id, tenant_id (FK), nome, sigla, hexadecimal |
| `produto` | id, tenant_id (FK), categoria_id (FK), colecao_id (FK, opcional), grade_id (FK), referencia, nome, marca, composicao, preco_custo, preco_venda, ncm, cest, cfop, situacao_tributaria, aliquota_icms, ativo |
| `produto_variacao` | id, tenant_id (FK), produto_id (FK), cor_id (FK), tamanho_id (FK), sku, codigo_barras, preco_venda (opcional), estoque_minimo, ativo |
| `produto_foto` | id, produto_id (FK), cor_id (FK, opcional), url, ordem |

O campo `ordem` do tamanho garante a sequência PP, P, M, G, GG na tela. Em ordem alfabética, ela sairia errada.

#### Estoque

| Tabela | Campos |
|---|---|
| `saldo_estoque` | variacao_id (PK, FK), quantidade, atualizado_em |
| `estoque_movimentacao` | id, tenant_id (FK), variacao_id (FK), tipo, quantidade (com sinal), venda_item_id (FK, opcional), troca_item_id (FK, opcional), usuario_id (FK), motivo, criado_em |

Tipos: `ENTRADA`, `VENDA`, `CANCELAMENTO`, `TROCA`, `AJUSTE`, `INVENTARIO`.

#### Caixa e venda

| Tabela | Campos |
|---|---|
| `caixa` | id, tenant_id (FK), terminal_id (FK), usuario_id (FK), status, fundo_inicial, valor_esperado, valor_contado, diferenca, aberto_em, fechado_em |
| `movimento_caixa` | id, caixa_id (FK), tipo, valor, motivo, usuario_id (FK), criado_em |
| `cliente` | id, tenant_id (FK), nome, cpf, telefone |
| `venda` | id, tenant_id (FK), numero, caixa_id (FK), operador_id (FK), vendedor_id (FK), cliente_id (FK, opcional), status, subtotal, desconto_total, total, codigo_troca, idempotency_key, finalizada_em, cancelada_em, cancelada_por (FK), motivo_cancelamento |
| `venda_item` | id, venda_id (FK), variacao_id (FK), nome_produto, nome_cor, nome_tamanho, sku, quantidade, preco_unitario, desconto_item, desconto_rateado, total_liquido, ncm, cfop, aliquota_icms |
| `pagamento` | id, venda_id (FK), forma, valor, troco, parcelas, status, nsu, txid_pix, criado_em |
| `comissao` | id, venda_id (FK), troca_id (FK, opcional), vendedor_id (FK), base, percentual, valor (negativo no estorno), criado_em |
| `documento_fiscal` | id, venda_id (FK), modelo, serie, numero, chave_acesso, status, protocolo, motivo_rejeicao, xml, criado_em |

- Movimento de caixa: `SANGRIA`, `SUPRIMENTO`, `DEVOLUCAO`.
- Forma de pagamento: `DINHEIRO`, `PIX`, `DEBITO`, `CREDITO`, `CREDITO_TROCA`, `VALE_TROCA`.
- `CREDITO_TROCA` é o crédito usado na hora da troca. `VALE_TROCA` é um vale emitido antes.

#### Troca

| Tabela | Campos |
|---|---|
| `troca` | id, tenant_id (FK), venda_origem_id (FK), venda_nova_id (FK, opcional), usuario_id (FK), autorizado_por (FK, opcional), valor_credito, criado_em |
| `troca_item` | id, troca_id (FK), venda_item_id (FK), quantidade, valor_credito, motivo, estado |
| `vale_troca` | id, tenant_id (FK), troca_id (FK), codigo, valor_inicial, saldo, validade, status, criado_em |
| `vale_troca_uso` | id, vale_troca_id (FK), pagamento_id (FK), valor, criado_em |

- Motivo: `TAMANHO`, `GOSTO`, `PRESENTE`, `DEFEITO`.
- Estado: `BOA_PARA_VENDA`, `COM_DEFEITO`.

#### Auditoria

| Tabela | Campos |
|---|---|
| `auditoria` | id, tenant_id (FK), usuario_id (FK), acao, entidade, entidade_id, dados (JSONB), criado_em |

### 6.5 Restrições e índices

| Tabela | Regra |
|---|---|
| `usuario` | `(tenant_id, email)` único |
| `produto` | `(tenant_id, referencia)` único |
| `produto_variacao` | `(produto_id, cor_id, tamanho_id)` único |
| `produto_variacao` | `(tenant_id, sku)` e `(tenant_id, codigo_barras)` únicos |
| `caixa` | Só um caixa `ABERTO` por terminal (índice único parcial) |
| `venda` | `(tenant_id, numero)`, `(tenant_id, codigo_troca)` e `(tenant_id, idempotency_key)` únicos |
| `venda` | Índices em `(tenant_id, finalizada_em)` e `(vendedor_id, finalizada_em)` |
| `estoque_movimentacao` | Índice em `(variacao_id, criado_em)` |
| `vale_troca` | `(tenant_id, codigo)` único e `saldo >= 0` |

---

## 7. Exemplo com números

Uma venda com desconto e uma troca feita depois:

| Peça | Preço | Desconto rateado | Valor pago |
|---|---|---|---|
| Moletom, Preto, M | R$ 200,00 | R$ 20,00 | R$ 180,00 |
| Camiseta, Branco, G | R$ 100,00 | R$ 10,00 | R$ 90,00 |
| **Total** | **R$ 300,00** | **R$ 30,00** | **R$ 270,00** |

O cliente devolve o moletom, que serviu pequeno, e leva uma calça de R$ 220,00:

1. O crédito é de R$ 180,00, o valor pago, e não R$ 200,00.
2. O moletom Preto M volta ao estoque: +1.
3. Uma venda nova é criada para a calça, com total de R$ 220,00.
4. Ela recebe R$ 180,00 como `CREDITO_TROCA` e R$ 40,00 em PIX.
5. A comissão do moletom é estornada e a da calça é lançada.

Se a calça custasse R$ 150,00, o cliente receberia um vale-troca de R$ 30,00.

---

## 8. Regras que não podem falhar

1. Item de venda, estoque e etiqueta apontam para a variação, nunca só para o produto.
2. Dinheiro usa `DECIMAL` no banco e `BigDecimal` no Java. Nunca `double`.
3. A finalização da venda é uma única transação.
4. A baixa de estoque trava a linha do saldo (`SELECT ... FOR UPDATE`), para dois caixas não venderem a última peça.
5. Venda finalizada não é editada. Ela é cancelada ou gera troca.
6. O crédito da troca é o valor pago, com o desconto rateado.
7. A quantidade trocada de um item nunca passa da quantidade vendida.
8. O uso do vale-troca também trava a linha, para o mesmo vale não ser usado duas vezes.
9. No rateio do desconto, os centavos que sobram vão para o último item.
10. Ações sensíveis geram auditoria.
11. Consultas filtram por `tenant_id`.

---

## 9. Telas

| Tela | O que faz |
|---|---|
| Login | PIN no caixa, e-mail e senha na gestão |
| Vender | Vitrine de peças, busca, sacola e desconto |
| Cor e tamanho | Escolha da variação com o saldo de cada uma |
| Pagamento | Formas combinadas, parcelas, troco e vale-troca |
| Venda finalizada | Cupom e cupom de troca |
| Trocas | Peças que voltam, peças que saem e diferença |
| Peças | Cadastro, grade e etiquetas |
| Estoque | Saldo por variação, entrada, ajuste e inventário |
| Caixa | Sangria, suprimento e fechamento |
| Histórico | Consulta e cancelamento de vendas |
| Notas fiscais | Situação, correção e reenvio |
| Relatórios | Vendas, comissão e peças paradas |
| Equipe | Convites e permissões |
| Auditoria | Consulta das ações sensíveis |
| Configurações | Loja, regras de venda, terminais e fiscal |

Visual: preto, branco e cinza-claro, com a peça em destaque, no mesmo estilo da loja virtual.

---

## 10. Tecnologia e implantação

- Java 21, Spring Boot, Spring Security e JWT
- PostgreSQL, com migrações em Flyway
- Docker Compose com backend, banco e proxy HTTPS
- VPS com Ubuntu LTS e 4 GB de RAM, com limite de memória por container
- Banco sem porta pública
- SSH só por chave e firewall com as portas 22, 80 e 443
- Backup diário copiado para fora do servidor, com teste de restauração

Com o sistema na VPS, a loja depende da internet para vender. Tenha uma segunda conexão, como um chip 4G, até o modo offline existir.

**Equipamentos da loja:** leitor de código de barras, impressora térmica de cupom, impressora de etiquetas, gaveta de dinheiro e maquininha.

---

## 11. Ordem de implementação

### Etapa 1: base
- [ ] Login, perfis e permissões
- [ ] Categorias, coleções, cores e grades
- [ ] Produtos e geração de variações
- [ ] Entrada e saldo de estoque por variação

### Etapa 2: vender
- [ ] Abertura e fechamento de caixa, sangria e suprimento
- [ ] Sacola com escolha de cor e tamanho
- [ ] Desconto com rateio e autorização
- [ ] Pagamento em dinheiro e finalização em transação
- [ ] Impressão de cupom e etiquetas

### Etapa 3: loja completa
- [ ] Troca de peças
- [ ] Vale-troca
- [ ] Comissão
- [ ] PIX e cartão com parcelas
- [ ] Cancelamento de venda

### Etapa 4: colocar em uso
- [ ] NFC-e em homologação e depois em produção
- [ ] Relatórios
- [ ] Consulta de auditoria
- [ ] Backup e monitoramento

### Etapa 5: depois
- [ ] Modo offline
- [ ] Itens da segunda fase

A auditoria deve ser gravada desde a etapa 1. Só a tela de consulta fica para depois.

---

## 12. Testes essenciais

- [ ] Dois caixas tentam vender a última peça ao mesmo tempo. Só um consegue.
- [ ] Vender Preto M não altera o saldo de Preto G nem de Branco M.
- [ ] A soma dos descontos rateados é igual ao desconto da venda, sem sobrar centavo.
- [ ] Trocar uma peça comprada com desconto devolve o valor pago.
- [ ] A mesma peça não pode ser trocada duas vezes.
- [ ] Peça com defeito não volta ao saldo de venda.
- [ ] Um vale-troca de R$ 80,00 usado em uma compra de R$ 50,00 fica com R$ 30,00.
- [ ] A mesma venda enviada duas vezes gera um só registro.
- [ ] Uma falha no meio da finalização não deixa nada gravado.

---

## 13. Glossário

- **Produto:** o modelo da peça, sem cor nem tamanho.
- **Variação:** produto com cor e tamanho definidos.
- **Grade:** conjunto de tamanhos de um produto.
- **SKU:** código interno da variação.
- **Coleção:** grupo de peças lançadas juntas.
- **Remarcação:** redução de preço para girar o estoque.
- **Cupom de troca:** comprovante sem preço que permite trocar a peça.
- **Vale-troca:** crédito do cliente para usar em outra compra.
- **Condicional:** peças que o cliente leva para provar antes de comprar.
- **Sangria e suprimento:** retirada e entrada de dinheiro no caixa.
- **NFC-e:** nota fiscal de consumidor eletrônica.
- **SEFAZ:** secretaria da Fazenda, que autoriza a nota.
- **Contingência:** emissão da nota quando a SEFAZ está fora do ar.
- **NCM e CFOP:** códigos fiscais da peça e da operação.
