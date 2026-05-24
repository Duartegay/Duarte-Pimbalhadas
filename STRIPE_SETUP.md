# Pagamentos e Gelato no Duarte Pimbalhadas

## Modo manual recomendado para começar

O checkout atual funciona sem Stripe:

1. O cliente adiciona produtos ao cesto.
2. Preenche dados na página `pagamentos.html`.
3. Escolhe MB WAY ou transferência.
4. O site abre um email com a encomenda completa.
5. Confirmas o pagamento manualmente.
6. Depois fazes a encomenda na Gelato.

Troca estes valores em `script.js` quando tiveres os teus dados:

```js
const MBWAY_NUMBER = "coloca-o-teu-numero";
const STORE_IBAN = "coloca-o-teu-iban";
```

## Stripe opcional no futuro

1. Cria uma conta Stripe e ativa os métodos Cartão, MB WAY e Multibanco.
2. Copia `.env.example` para `.env`.
3. Troca `STRIPE_SECRET_KEY` pela tua chave secreta da Stripe.
4. Em produção, troca `SITE_URL` pelo domínio real do site.
5. Arranca o servidor com:

```powershell
& "C:\Users\duart\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" server.js
```

Nunca coloques a chave secreta Stripe em HTML, CSS ou JavaScript público.

## Gelato print-on-demand

1. Copia `gelato-products.example.json` para `gelato-products.json`.
2. Em cada produto/tamanho/cor, troca `productUid` pelo UID real do catálogo Gelato.
3. Troca os `url` dos ficheiros por URLs públicos dos teus ficheiros finais de impressão.
4. No `.env`, adiciona `GELATO_API_KEY`.
5. Mantém `GELATO_ORDER_TYPE=draft` enquanto testas. Quando estiver tudo validado, muda para `order`.
6. Configura no painel Stripe um webhook para:

```text
https://o-teu-dominio.pt/api/stripe-webhook
```

Evento necessário:

```text
checkout.session.completed
```

Quando a Stripe confirmar o pagamento, o servidor lê a encomenda pendente e cria a ordem na Gelato.
