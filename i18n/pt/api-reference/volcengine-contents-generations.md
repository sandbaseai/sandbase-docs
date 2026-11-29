---
i18nSource: 03c8a99319e96858
title: Seedance Video (Volcengine Ark Protocol)
description: Gere vídeos Seedance 2.0 e 2.5 por meio do protocolo de tarefas Volcengine Ark Contents Generations, incluindo entradas, polling, cobrança e Assets de mídia.
aside: false
outline: false
apiReference:
  title: Seedance Video
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: Envie uma tarefa de vídeo Seedance. Uma submissão bem-sucedida retorna HTTP 200 e um id de tarefa SandBase.
  groups:
    - title: Corpo da solicitação
      fields:
        - name: model
          type: string
          required: true
          description: "Identificador de modelo compatível: bytedance/seedance/2.0-official ou bytedance/seedance/2.5-official."
        - name: content
          type: array
          required: true
          description: Texto digitado e entradas de mídia opcionais. As formas dos itens são validadas pelo modelo.
        - name: duration
          type: integer
          required: false
          description: Encaminhado ao modelo sem alterações. A validação do modelo se aplica.
        - name: resolution
          type: string
          required: false
          description: Encaminhado ao modelo sem alterações. A validação do modelo se aplica.
        - name: ratio
          type: string
          required: false
          description: Encaminhado ao modelo sem alterações. A validação do modelo se aplica.
        - name: generate_audio
          type: boolean
          required: false
          description: Encaminhado ao modelo sem alterações. Solicite áudio gerado quando suportado.
  examples:
    - label: Text to video
      language: bash
      code: |-
        curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
          -H "Authorization: Bearer $SANDBASE_API_KEY" \
          -H "Content-Type: application/json" \
          -d '{
            "model": "bytedance/seedance/2.0-official",
            "content": [{"type": "text", "text": "A paper boat crossing a rain puddle"}],
            "duration": 5,
            "resolution": "720p"
          }'
  response:
    status: 200 OK
    code: '{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }'
---

<ApiReferencePage />

## Guia do Seedance {#seedance-guide}

O Seedance gera vídeo a partir de texto, quadros inicial e final, e referências multimodais como imagens, vídeo e
áudio. Use-o para qualquer coisa, desde um clipe simples de texto para vídeo até uma tomada dirigida que siga um sujeito
visual, movimento de câmera e trilha sonora.

A geração é assíncrona. Envie uma tarefa e depois faça polling até que ela atinja um status terminal.

## Escolhendo um modelo {#choosing-a-model}

| `model` | Melhor para | Resoluções de saída |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | entrega em 1080p e maior resolução de saída disponível | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | geração de menor custo quando 480p ou 720p é suficiente | 480p, 720p |

Ambos os modelos aceitam a mesma entrada multimodal e suportam fluxos de trabalho de texto para vídeo, imagem para
vídeo e referência multimodal em uma única estrutura de request. Escolha `2.0-official` quando 480p ou 720p atender às
suas necessidades e você quiser a opção de menor preço. Escolha `2.5-official` quando precisar de 1080p.

## Referência da API {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

Listar tarefas e cancelar ou excluir uma tarefa não são suportados. Armazene o `id` da tarefa retornado para recuperar o
resultado.

Autentique cada request com a mesma API key usada para criar a tarefa:

```
Authorization: Bearer $SANDBASE_API_KEY
```

O valor de `model` deve corresponder a um dos nomes em [Escolhendo um modelo](#escolhendo-um-modelo). O polling é a
forma suportada de receber resultados; não dependa de `callback_url` para este endpoint.

## Início rápido {#quickstart}

Envie uma tarefa:

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "A slow cinematic push across an alpine lake at sunrise"}
    ],
    "ratio": "16:9",
    "resolution": "720p",
    "duration": 5,
    "generate_audio": true
  }'
```

```json
{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }
```

Faça polling da tarefa com esse id a cada 5 a 10 segundos até que `status` seja `succeeded`, `failed`, `expired` ou
`cancelled`:

```bash
curl https://api.sandbase.ai/api/v3/contents/generations/tasks/158d2649-e01d-45b9-b88a-ef3c450c601c \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "158d2649-e01d-45b9-b88a-ef3c450c601c",
  "model": "bytedance/seedance/2.5-official",
  "status": "succeeded",
  "created_at": 1787059000,
  "updated_at": 1787059150,
  "content": { "video_url": "https://media.sandbase.ai/files/158d2649.../0.mp4" },
  "usage": { "completion_tokens": 108900, "total_tokens": 108900 }
}
```

O vídeo gerado está disponível em `content.video_url`.

## Escolha um fluxo de trabalho de entrada {#choose-an-input-workflow}

A API suporta sete fluxos de trabalho de entrada comuns. Cada item em `content` tem um `type`; a combinação de tipos de
itens e roles seleciona o fluxo de trabalho:

| Objetivo | Combinação de `content` | Use quando |
| --- | --- | --- |
| Texto para vídeo | Texto | A cena pode ser descrita inteiramente no prompt |
| Animar um quadro inicial | Texto (opcional) + imagem com `first_frame` | O primeiro quadro deve corresponder a uma imagem fornecida |
| Transição entre dois quadros | Texto (opcional) + `first_frame` + `last_frame` | A tomada precisa de um início e fim controlados |
| Seguir uma referência visual | Texto (opcional) + imagem com `reference_image` | Um sujeito, produto, figurino ou estilo visual deve permanecer reconhecível |
| Seguir movimento ou linguagem de câmera | Texto (opcional) + vídeo com `reference_video` | Movimento, timing, ritmo de edição ou movimento de câmera vêm de um clipe de referência |
| Adicionar uma referência de áudio | Texto/imagem/vídeo + áudio com `reference_audio` | Diálogo, música, voz ou design de som devem orientar o resultado |
| Direção multimodal completa | Texto + referências de imagem + vídeo + áudio | Diferentes assets controlam aparência, movimento e som em uma única tomada |

Áudio não pode existir sozinho. Toda request que inclua um item de áudio também deve incluir pelo menos um item de texto,
imagem ou vídeo.

### Formas dos itens de content {#content-item-shapes}

```json
{ "type": "text", "text": "A puppy running across a sunlit lawn" }
```

```json
{ "type": "image_url", "image_url": { "url": "https://example.com/ref.jpg" }, "role": "reference_image" }
```

```json
{ "type": "video_url", "video_url": { "url": "https://example.com/ref.mp4" }, "role": "reference_video" }
```

```json
{ "type": "audio_url", "audio_url": { "url": "https://example.com/bgm.mp3" }, "role": "reference_audio" }
```

`role` indica como o modelo deve usar o asset:

| Asset | `role` | Efeito |
| --- | --- | --- |
| Image | `first_frame` | Use a imagem como o quadro inicial |
| Image | `last_frame` | Use a imagem como o quadro final; inclua um `first_frame` na mesma request |
| Image | `reference_image` | Referencie o sujeito, composição, produto, figurino ou estilo visual |
| Video | `reference_video` | Referencie movimento, trabalho de câmera, timing ou ritmo de edição |
| Audio | `reference_audio` | Referencie voz, diálogo, música ou design de som |

Itens de imagem aceitam uma URL pública ou um valor inline `data:image/...;base64,...`. Referências de vídeo e áudio
devem usar URLs públicas que o modelo possa baixar.

Incluir qualquer item `video_url` coloca a request no modo video-to-video, o que altera a taxa de tokens. Veja
[Billing](#billing).

## Receitas comuns {#common-recipes}

Os exemplos abaixo mostram bodies de request. Envie qualquer um deles para o endpoint de create-task mostrado em
[Início rápido](#início-rápido).

### Animar um quadro inicial {#animate-a-first-frame}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "The woman slowly looks up and smiles as the camera gently pushes in"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 5,
  "generate_audio": true
}
```

### Criar uma transição de quadro inicial para quadro final {#create-a-first-to-last-frame-transition}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "A smooth transition from a bright afternoon into a neon-lit night"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"},
    {"type": "image_url", "image_url": {"url": "https://example.com/last-frame.jpg"}, "role": "last_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 6
}
```

### Dirigir uma tomada com referências de imagem, vídeo e áudio {#direct-a-shot-with-image-video-and-audio-references}

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "First-person fruit tea commercial, camera pushes in on the layered foam"},
      {"type": "image_url", "image_url": {"url": "https://example.com/ref.jpg"}, "role": "reference_image"},
      {"type": "video_url", "video_url": {"url": "https://example.com/ref.mp4"}, "role": "reference_video"},
      {"type": "audio_url", "audio_url": {"url": "https://example.com/bgm.mp3"}, "role": "reference_audio"}
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 11
  }'
```

Use o prompt para atribuir uma função clara a cada referência: por exemplo, “mantenha a aparência do produto da imagem,
use o movimento de câmera do vídeo e siga o ritmo do áudio.” Isso é mais confiável do que pedir a cada asset que
controle o resultado inteiro.

## Escrevendo um prompt eficaz {#writing-an-effective-prompt}

Um prompt prático geralmente segue esta ordem:

1. **Sujeito** — quem ou o que aparece na tomada.
2. **Ação** — o que muda ou se move.
3. **Cena** — local, hora do dia, clima e detalhes ao redor.
4. **Estilo visual** — cinematográfico, documentário, comercial de produto, animação e assim por diante.
5. **Câmera** — enquadramento, sensação da lente, movimento de câmera e cortes.
6. **Som** — diálogo, ambiência, música ou efeitos quando `generate_audio` está habilitado.

Seja explícito sobre o que deve permanecer estável. Por exemplo: “A etiqueta do produto permanece legível, a câmera faz
um único push-in lento, sem cortes de cena, som ambiente natural.” Quando várias referências estiverem presentes,
descreva qual qualidade visual ou de movimento deve ser tomada de cada uma.
## Opções de saída {#output-options}

| Parâmetro | Tipo | Padrão | Valores |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` não suporta `1080p` |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` escolhe uma proporção a partir da entrada e do prompt |
| `duration` | integer | `5` | 4 a 15 segundos, ou `-1` para deixar o modelo escolher dentro do intervalo suportado |
| `generate_audio` | boolean | `true` | Gera voz sincronizada, efeitos sonoros e música de fundo |
| `seed` | integer | `-1` | `-1` a `2^32-1`. O mesmo prompt e seed produzem saída semelhante, não idêntica |
| `watermark` | boolean | `false` | Adiciona uma marca d'água gerada por IA no canto inferior direito |
| `tools` | array | `[]` | `[{"type": "web_search"}]` habilita a busca na web enquanto planeja a cena |

### Controle de tarefa {#task-control}

| Parâmetro | Tipo | Padrão | Observações |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | Tempo limite da tarefa em segundos, de 3600 a 259200. Uma tarefa que passar disso se torna `expired` |
| `service_tier` | string | `default` | Estes modelos não suportam `flex` |
| `safety_identifier` | string | — | Identificador opaco do usuário final, com no máximo 64 caracteres. Envie um hash, não dados pessoais brutos |

### Tamanho do frame {#frame-size}

`resolution` e `ratio` juntos determinam as dimensões em pixels:

| Resolução | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## Status da tarefa {#task-status}

| `status` | Significado | O que fazer |
| --- | --- | --- |
| `queued` | Aceita, aguardando para iniciar | Continue consultando a cada 5 a 10 segundos |
| `running` | Gerando | Continue consultando |
| `succeeded` | Concluída | Baixe `content.video_url` |
| `failed` | Rejeitada pela revisão de conteúdo, ou o modelo encontrou um erro | Leia `error.message`. Ajuste o prompt antes de tentar novamente |
| `expired` | Ultrapassou `execution_expires_after` | Envie novamente |
| `cancelled` | Encerrada antes do início da geração | Envie novamente |

### Campos da tarefa {#task-fields}

| Campo | Tipo | Observações |
| --- | --- | --- |
| `id` | string | O id da tarefa retornado no envio |
| `model` | string | O valor de `model` que você enviou |
| `status` | string | Veja acima |
| `created_at` | integer | Segundos Unix |
| `updated_at` | integer | Segundos Unix. É igual a `created_at` até a tarefa terminar |
| `content` | object | Vazio até a tarefa ser concluída com sucesso. Contém o `video_url` gerado |
| `usage` | object | Contagens de tokens. Veja [Cobrança](#billing) |
| `error` | object | Presente para `failed` e `expired`. Contém `code` e `message` |

### Fluxo completo em Python {#complete-python-flow}

```python
import os
import time

import requests

BASE_URL = "https://api.sandbase.ai/api/v3/contents/generations/tasks"
HEADERS = {
    "Authorization": f"Bearer {os.environ['SANDBASE_API_KEY']}",
    "Content-Type": "application/json",
}

task = requests.post(
    BASE_URL,
    headers=HEADERS,
    json={
        "model": "bytedance/seedance/2.5-official",
        "content": [
            {
                "type": "text",
                "text": "A quiet shoreline at sunrise, gentle waves, one slow camera push-in",
            }
        ],
        "ratio": "16:9",
        "resolution": "720p",
        "duration": 5,
        "generate_audio": True,
    },
)
task.raise_for_status()
task_id = task.json()["id"]

while True:
    time.sleep(8)
    result = requests.get(f"{BASE_URL}/{task_id}", headers=HEADERS)
    result.raise_for_status()
    data = result.json()
    print(data["status"])

    if data["status"] == "succeeded":
        print(data["content"]["video_url"])
        break
    if data["status"] in {"failed", "expired", "cancelled"}:
        raise RuntimeError(data.get("error", {"message": data["status"]}))
```

## Cobrança {#billing}

Estes modelos cobram com base em `usage.completion_tokens`, que a tarefa informa quando termina. A taxa de tokens depende de duas
dimensões:

- **Se a entrada inclui vídeo.** Solicitações de vídeo para vídeo, ou seja, qualquer item `content` do tipo `video_url`, são cobradas a
  uma taxa menor do que texto para vídeo.
- **Resolução de saída.** Para `2.5-official`, 1080p cobra mais do que 480p e 720p. A taxa de `2.0-official` não varia
  conforme a resolução.

`usage` informa `completion_tokens` e `total_tokens`, que atualmente são iguais. Ele fica vazio enquanto a tarefa está em execução.
Veja o seu [histórico da conta](/api-reference/account/history) para cobranças reais, e o
[guia de preços](/guides/billing) para as taxas atuais.

## Erros {#errors}

Uma solicitação inválida retorna um erro imediatamente. Um erro durante a geração aparece na tarefa após a consulta. Ambos usam um
objeto `error` com um `code` legível por máquina e uma `message` legível por humanos:

```json
{ "error": { "code": "InvalidParameter", "message": "model is required", "type": "BadRequest" } }
```

| HTTP | `code` | `type` |
| --- | --- | --- |
| 400 | `InvalidParameter` | `BadRequest` |
| 401 | `AuthenticationError` | `Unauthorized` |
| 403 | `PermissionDenied` | `Forbidden` |
| 404 | `ResourceNotFound` | `NotFound` |
| 429 | `RateLimitExceeded` | `TooManyRequests` |
| 500 | `InternalServiceError` | `InternalServerError` |
| 503 | `InternalServiceError` | `ServiceUnavailable` |

Etapas comuns de recuperação:

| Resultado | O que tentar |
| --- | --- |
| `400 InvalidParameter` | Verifique o nome do modelo, o conteúdo obrigatório, os papéis, a resolução, a duração e as URLs dos assets |
| Status da tarefa `failed` com um erro de revisão de conteúdo | Reescreva o prompt ou substitua o asset de referência sinalizado antes de enviar novamente |
| Status da tarefa `expired` | Envie uma nova tarefa; considere um `execution_expires_after` maior para clipes longos ou de alta resolução |
| `429 RateLimitExceeded` | Sua organização atingiu o limite de concorrência de vídeo ou um limite por minuto; veja [Limites de concorrência](/guides/concurrency-limits). Aguarde uma tarefa em execução terminar ou tente novamente com backoff exponencial |
| `503 ServiceUnavailable` | Tente a mesma solicitação novamente após um curto atraso |
## Use registered media Assets {#use-registered-media-assets}

SandBase expõe o protocolo oficial compatível de Asset em `/v1/assets`. A solicitação de Asset e a referência retornada `asset://`
seguem o protocolo oficial, e a referência é passada sem alterações na solicitação nativa de ByteDance Contents
Generations. Tanto
`bytedance/seedance/2.5-official` quanto `bytedance/seedance/2.0-official` aceitam essa referência
onde normalmente aceitam uma URL pública HTTP(S).

O fluxo completo é:

1. Registre uma URL de mídia acessível com `POST /v1/assets`.
2. Consulte `GET /v1/assets/{external_id}` até que o provedor informe que o Asset está utilizável.
3. Coloque o `asset_url` retornado em um item `content` do Seedance e envie a tarefa de geração.

### Operações oficiais compatíveis com Asset {#official-compatible-asset-operations}

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/v1/assets` | Registre uma URL de mídia acessível e receba uma referência `asset://` oficial compatível |
| `GET` | `/v1/assets/{external_id}` | Leia o status do provedor e obtenha a URL atual de pré-visualização/download |

A API pública atualmente expõe registro e consulta. Grupos de Asset, listagem, renomeação, atualização e exclusão não são
operações públicas. Os Assets pertencem à organização associada à chave de API.

### Etapa 1: registrar o Asset {#step-1-register-the-asset}

Envie a URL acessível para `POST /v1/assets`. `asset_type` diferencia maiúsculas de minúsculas e deve ser `Image`, `Video` ou `Audio`:

```bash
curl -X POST https://api.sandbase.ai/v1/assets \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/product-reference.png",
    "asset_type": "Image",
    "name": "Product reference"
  }'
```

Salve `asset_url` da resposta:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

O valor após `asset://` é o `external_id` usado pela operação de consulta oficial compatível.

### Etapa 2: verificar prontidão {#step-2-check-readiness}

Consulte o Asset com o `external_id`, sem o prefixo `asset://`:

```bash
curl https://api.sandbase.ai/v1/assets/asset-20260710150403-hx4hf \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "external_id": "asset-20260710150403-hx4hf",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "status": "Active",
  "asset_type": "Image",
  "name": "Product reference",
  "download_url": "https://media.example.com/current-signed-url",
  "created_at": "2026-07-10T15:04:03Z"
}
```

Trate `status` como um valor aberto do provedor, e não como um enum exaustivo. Aguarde até que o provedor informe um
estado utilizável antes de enviar a tarefa de geração; um valor comum de pronto é `Active`. `download_url` é gerenciado pelo provedor e
pode ficar vazio durante o processamento. Consulte o Asset novamente quando precisar de uma URL atual de pré-visualização. Continue usando o
`asset_url` persistente nas solicitações do Seedance em vez de copiar `download_url`.

### Etapa 3: gerar com o Asset {#step-3-generate-with-the-asset}

Coloque `asset_url` no campo de URL que corresponde ao tipo de mídia. Este exemplo usa a imagem registrada como uma
referência visual:

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {
        "type": "text",
        "text": "Create a cinematic product shot. Keep the bottle shape and label from the reference image."
      },
      {
        "type": "image_url",
        "image_url": {"url": "asset://asset-20260710150403-hx4hf"},
        "role": "reference_image"
      }
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 5,
    "generate_audio": true
  }'
```

A resposta de criação retorna um `id` de tarefa. Faça polling em
`GET /api/v3/contents/generations/tasks/{task_id}` conforme descrito na página do modelo selecionado.

### Escolha o item de conteúdo e a função {#choose-the-content-item-and-role}

| Asset type | `content[].type` | URL field | Supported role | Use it for |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | Inicie o vídeo a partir deste frame exato |
| Image | `image_url` | `image_url.url` | `last_frame` | Termine neste frame; inclua um `first_frame` na mesma solicitação |
| Image | `image_url` | `image_url.url` | `reference_image` | Preserve um sujeito, produto, composição, figurino ou estilo visual |
| Video | `video_url` | `video_url.url` | `reference_video` | Siga movimento, timing, trabalho de câmera ou ritmo de edição |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | Siga voz, diálogo, música ou design de som |

Audio não pode ser a única entrada. Combine um Asset `reference_audio` com texto, uma imagem ou um vídeo. Qualquer solicitação que
contenha um `video_url` usa a tarifa de cobrança de video-to-video.

#### Exemplo de Asset de vídeo {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Exemplo de Asset de áudio {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### URL direta ou referência `asset://`? {#direct-url-or-asset-reference}

| Input | Best when | Trade-off |
| --- | --- | --- |
| Public HTTP(S) URL | A mídia já está hospedada e será usada uma vez | Caminho mais rápido, mas a URL deve permanecer acessível durante o envio da tarefa e a busca do provedor |
| `asset://` reference | A mídia é reutilizada por meio do protocolo oficial de Asset | Adiciona uma etapa de registro/prontidão e depois fornece uma referência persistente para tarefas futuras do Seedance |

Para parâmetros de solicitação, polling, status de tarefa e cobrança, consulte o [Guia do Seedance](#seedance-guide) acima.

## Recursos oficiais da ByteDance {#official-bytedance-resources}
- [Documentação de geração de vídeo do Seedance](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [Create contents generation task API](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Guia de prompting do Seedance 2.0](https://www.volcengine.com/docs/82379/2222480?lang=en)