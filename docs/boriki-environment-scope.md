# Borikí · Metadatos de aislamiento del 14 de diciembre de 2026

Estado final previo a publicación. 75 asignaciones. DATABASE_URL de loopback se limita a Development. Preview recibe su propia DATABASE_URL sensible y SIGNATURE_EVENT_HMAC_CURRENT_VERSION, SIGNATURE_EVENT_HMAC_KEYS_JSON y SIGNATURE_NETWORK_EVIDENCE_HMAC_KEY independientes, las dos últimas sensibles. Total de 14 entradas Preview sin asignaciones comunes con Production. Los inventarios siguientes conservan el historial.

Actualización posterior al inventario de 64 asignaciones. Se añadieron siete entradas exclusivas de Preview, con un total de 71. R2_ACCOUNT_ID identifica la cuenta sin conceder acceso. R2_BUCKET_NAME y SIGNATURES_R2_BUCKET_NAME identifican los dos buckets privados de pruebas. R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, SIGNATURES_R2_ACCESS_KEY_ID y SIGNATURES_R2_SECRET_ACCESS_KEY son sensibles, nuevas e independientes por bucket. Las filas de Production permanecen intactas. R2_PUBLIC_BASE_URL sigue solo en Production.

Proyecto borikipr/borikipr-web. P significa Production, V Preview y D Development. Cada fila corresponde a una asignación del proyecto, sin valores. Las entradas sensibles no admiten una comparación de contenido. No se enviaron valores en los cambios de ámbito.

| Variable | Antes | Después | Tipo |
|---|---|---|---|
| `ADMIN_PASS_1` | P + V | P | sensitive |
| `ADMIN_PASS_2` | P + V | P | sensitive |
| `ADMIN_USER_1` | P + V | P | sensitive |
| `ADMIN_USER_2` | P + V | P | sensitive |
| `AZURE_TRANSLATOR_ENDPOINT` | P | P | sensitive |
| `AZURE_TRANSLATOR_KEY` | P | P | sensitive |
| `AZURE_TRANSLATOR_REGION` | P | P | sensitive |
| `CLARITY_API_TOKEN` | P + V | P | sensitive |
| `CLARITY_PROJECT_ID` | P + V | P | sensitive |
| `CONTACT_FROM_EMAIL` | D + P + V | P | encrypted |
| `CONTACT_TO_EMAIL` | D + P + V | P | encrypted |
| `CRON_SECRET` | P | P | sensitive |
| `DATABASE_URL` | D + V | D + V | encrypted |
| `DATABASE_URL` | P | P | sensitive |
| `GA4_AUTH_MODE` | P | P | encrypted |
| `GA4_CLIENT_EMAIL` | P + V | P | sensitive |
| `GA4_GCP_PROJECT_ID` | P | P | encrypted |
| `GA4_PROPERTY_ID` | P + V | P | sensitive |
| `GA4_WIF_BUILD_CANARY` | P | P | encrypted |
| `GA4_WORKLOAD_IDENTITY_PROVIDER_RESOURCE` | P | P | encrypted |
| `MULTILINGUAL_ENABLED` | P | P | sensitive |
| `NEXT_PUBLIC_CLARITY_PROJECT_ID` | P + V | P | sensitive |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | P + V | P | sensitive |
| `NEXT_PUBLIC_SITE_URL` | Alta | D | encrypted |
| `NEXT_PUBLIC_SITE_URL` | Alta | V | encrypted |
| `PROPERTY_CHARACTERISTICS_WRITER_HOST` | P | P | encrypted |
| `PROPERTY_CHARACTERISTICS_WRITER_ROLE` | P | P | encrypted |
| `PROPERTY_CHARACTERISTICS_WRITES` | P | P | encrypted |
| `R2_ACCESS_KEY_ID` | D + P + V | P | encrypted |
| `R2_ACCOUNT_ID` | D + P + V | P | encrypted |
| `R2_BUCKET_NAME` | D + P + V | P | encrypted |
| `R2_PUBLIC_BASE_URL` | D + P + V | P | encrypted |
| `R2_SECRET_ACCESS_KEY` | D + P + V | P | encrypted |
| `RATE_LIMIT_HASH_SECRET` | D | D | sensitive |
| `RATE_LIMIT_HASH_SECRET` | V | V | sensitive |
| `RATE_LIMIT_HASH_SECRET` | P | P | sensitive |
| `RESEND_API_KEY` | D + P + V | P | sensitive |
| `SESSION_SECRET` | Alta | D | encrypted |
| `SESSION_SECRET` | Alta | V | sensitive |
| `SESSION_SECRET` | D + P + V | P | encrypted |
| `SIGNATURES_R2_ACCESS_KEY_ID` | P | P | sensitive |
| `SIGNATURES_R2_BUCKET_NAME` | P | P | encrypted |
| `SIGNATURES_R2_SECRET_ACCESS_KEY` | P | P | sensitive |
| `SIGNATURE_EVENT_HMAC_CURRENT_VERSION` | P | P | sensitive |
| `SIGNATURE_EVENT_HMAC_KEYS_JSON` | P | P | sensitive |
| `SIGNATURE_NETWORK_EVIDENCE_HMAC_KEY` | P | P | sensitive |
| `SIGNATURE_REPLY_TO_EMAIL` | P | P | sensitive |
| `SIGNING_INTERNAL_CANARY_ENABLED` | P | P | encrypted |
| `SIGNING_NEON_RECOVERY_PROVEN` | P | P | encrypted |
| `SIGNING_PUBLIC_ENABLED` | P | P | encrypted |
| `SIGNING_PUBLIC_READINESS_SHA256` | P | P | encrypted |
| `SIGNING_R2_INDEPENDENT_RECOVERY_PROVEN` | P | P | encrypted |
| `TRANSLATION_CRON_SECRET` | P | P | sensitive |
| `TRANSLATION_PROVIDER` | P | P | sensitive |
| `TRANSLATION_PROVIDER_TIMEOUT_MS` | P | P | sensitive |
| `TRANSLATION_WORKER_BATCH_SIZE` | P | P | sensitive |
| `TRANSLATION_WORKER_CONCURRENCY` | P | P | sensitive |
| `TRANSLATION_WORKER_ENABLED` | P | P | sensitive |
| `TRANSLATION_WORKER_ID` | P | P | sensitive |
| `TRANSLATION_WORKER_LOCK_TIMEOUT_MS` | P | P | sensitive |
| `VERCEL_ANALYTICS_PROJECT_ID` | P + V | P | sensitive |
| `VERCEL_ANALYTICS_TEAM_ID` | P + V | P | sensitive |
| `VERCEL_ANALYTICS_TEAM_SLUG` | P + V | P | sensitive |
| `VERCEL_API_TOKEN` | P + V | P | sensitive |

## Histórico Preview

Los grupos recogen nombres relevantes disponibles en los metadatos de cada compilación. No prueban el valor retenido ni su vigencia. Comprobación HEAD sin sesión ni seguimiento de redirecciones sobre el icono de cada despliegue listo. SSO indica 302 a la autenticación de Vercel. No cubre alias, rutas con excepciones ni accesos autorizados.

- Grupo 1 · ADMIN_PASS_1, ADMIN_PASS_2, ADMIN_USER_1, ADMIN_USER_2, CLARITY_API_TOKEN, CLARITY_PROJECT_ID, CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL, DATABASE_URL, GA4_CLIENT_EMAIL, GA4_PROPERTY_ID, NEXT_PUBLIC_CLARITY_PROJECT_ID, NEXT_PUBLIC_GA_MEASUREMENT_ID, R2_ACCESS_KEY_ID, R2_ACCOUNT_ID, R2_BUCKET_NAME, R2_PUBLIC_BASE_URL, R2_SECRET_ACCESS_KEY, RATE_LIMIT_HASH_SECRET, RESEND_API_KEY, SESSION_SECRET, VERCEL_ANALYTICS_PROJECT_ID, VERCEL_ANALYTICS_TEAM_ID, VERCEL_ANALYTICS_TEAM_SLUG, VERCEL_API_TOKEN, VERCEL_AUTOMATION_BYPASS_SECRET.
- Grupo 2 · CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL, DATABASE_URL, R2_ACCESS_KEY_ID, R2_ACCOUNT_ID, R2_BUCKET_NAME, R2_PUBLIC_BASE_URL, R2_SECRET_ACCESS_KEY, RESEND_API_KEY, SESSION_SECRET.

| ID de Vercel | UTC | Commit | Estado | Grupo | Protección observada |
|---|---|---|---|---|---|
| dpl_7N2ky14MKomLmGJQFvqXkAbYwNay | 2026-12-04 | fd682e7c9e | READY | 1 | SSO |
| dpl_D5QbnZFuh9t7UXMbrx8AwbR2bpEj | 2026-12-04 | 8c29ffc3f8 | READY | 1 | SSO |
| dpl_8SJNeA1wpjrAsEkQMxagBgUnBbDt | 2026-12-04 | 277bce8582 | READY | 1 | SSO |
| dpl_78mKVvgdPAX7MNxDxNUKHdkYpdWB | 2026-12-03 | b57a80cd7a | READY | 1 | SSO |
| dpl_CYPkwMsdgYKWFdXit9YZ6NSQ3M6y | 2026-12-03 | c3da322a85 | READY | 1 | SSO |
| dpl_FLCmTaaYYWexKn53xWdkDhk7nQKv | 2026-12-03 | 01938e3fa9 | READY | 1 | SSO |
| dpl_Hq1xaNqtKzKuxNeEnwPseALYmPM6 | 2026-12-03 | 2ad33461e3 | READY | 1 | SSO |
| dpl_Hc9bh9YLs2TGCA1rbZYFfBxGWHu4 | 2026-12-03 | 62fc30efb4 | READY | 1 | SSO |
| dpl_BL9z2WXZBkQt4pMYfz5f6fX74voW | 2026-12-03 | 70db44087a | READY | 1 | SSO |
| dpl_8tomVrxnQXxjVQUcoSQUpGSXK9ss | 2026-12-03 | df0bb01de4 | READY | 1 | SSO |
| dpl_DzsU7gDVSypCwDvmMdgpMtN29AEN | 2026-12-03 | 9703753232 | READY | 1 | SSO |
| dpl_5oCDLG7XRGzS5HpJT7N4wUdnzLiv | 2026-12-02 | 9165e181d3 | READY | 1 | SSO |
| dpl_FYjFZjHJdRg7g2nAD3iUKNDwaJXi | 2026-12-02 | d6c7d3e823 | READY | 1 | SSO |
| dpl_2PF7cJwyYySxUSdqHAdCVYkzgMhz | 2026-12-02 | 7a07c85c00 | READY | 1 | SSO |
| dpl_BAN9s9f9sFu2repco34RvBjWMbpV | 2026-12-02 | 7a07c85c00 | READY | 1 | SSO |
| dpl_8eFEVQCALciq4FFX9YzwarPrm7iC | 2026-12-02 | 52ee0c994c | READY | 1 | SSO |
| dpl_GQDcxGZt3t7gkj9gjq1SQGDC1vMy | 2026-12-02 | a93dd2a0de | READY | 1 | SSO |
| dpl_2vrkCXPc3UQXKH4xLPo8zYs7YAax | 2026-12-02 | 67cb2b7cd1 | READY | 1 | SSO |
| dpl_EQWubwFA65U7rzVGSgxDwDKNZ5z7 | 2026-12-02 | a8d3c8c912 | READY | 1 | SSO |
| dpl_Hwiz4DPCXEjggTEgVtxk7m4RaBrU | 2026-12-02 | c57af7cec6 | READY | 1 | SSO |
| dpl_4udpVryQsNWJTvD6MKhNt4kqBe5D | 2026-12-02 | e17e8161aa | READY | 1 | SSO |
| dpl_3pjGaZs2eUbpXU2RUTBJej8xxdE1 | 2026-12-02 | 6c5ede7081 | READY | 1 | SSO |
| dpl_EQfg2ccfKRHZsyXXapY3fN63JuJ7 | 2026-12-02 | 750ab78da4 | READY | 1 | SSO |
| dpl_6D61A5X4ZcgpvwihT2jJF9LUxiqx | 2026-12-02 | e4f673ec4f | READY | 1 | SSO |
| dpl_F3Yg34r5xGnxZJZ9YAAXEPz3Tdrb | 2026-12-02 | c0862a38fe | READY | 1 | SSO |
| dpl_5n8ewrW76xhYdrSuvofiKBRumXR9 | 2026-12-02 | eb709de699 | READY | 1 | SSO |
| dpl_ALJ8jUiWs4mAyTkLqZ7vjr5g2Pwy | 2026-12-02 | 18a816315e | READY | 1 | SSO |
| dpl_2M9NGP5CCFVaDACU4TKt8bYErQ5n | 2026-12-02 | 4294a42f13 | READY | 1 | SSO |
| dpl_J2iPJTnz1PC5GTBX4ARWDSqDFAyo | 2026-12-02 | 4f9672f380 | READY | 1 | SSO |
| dpl_B3UW15LAgzEj3tE8RMRmfRieEGfg | 2026-12-02 | 54ed21628b | READY | 1 | SSO |
| dpl_3Ff2MLMW6PWA4zbieFgtmTvVywi7 | 2026-12-01 | b680c703cf | READY | 1 | SSO |
| dpl_8qzSTQyUFaGi3Tod6V36tawDnLTa | 2026-12-01 | c3a11bb8e4 | READY | 1 | SSO |
| dpl_2ezACMwpZbGwNg4HAUqab21Ph7o7 | 2026-12-01 | 9f1578b54f | READY | 1 | SSO |
| dpl_ChZ4CeAxFF56gDHPrBKQABt2f6HL | 2026-12-01 | 07439bb724 | READY | 1 | SSO |
| dpl_DQDfAKcicbSMxzpBcxmMY5PrvEjC | 2026-12-01 | d4dcc30832 | READY | 1 | SSO |
| dpl_8uVqUrTo1VGt92d8WaNGEQj4bbeU | 2026-12-01 | c291b0a8cf | READY | 1 | SSO |
| dpl_5my39bYrj8VJjneyFKvasxrdohhn | 2026-11-30 | 5876bad007 | READY | 1 | SSO |
| dpl_GrRuJ7qwmEMZBTzDhix9fq9vrJ9h | 2026-11-30 | edc4055b1e | READY | 1 | SSO |
| dpl_FjQNjS7csQaUcSYz9MaSkAAUmmXw | 2026-11-30 | fec8486788 | READY | 1 | SSO |
| dpl_6At3nMD1At7f1TreFRcMZLgTzPjC | 2026-11-30 | 51fc0beb87 | READY | 1 | SSO |
| dpl_HmBtpNMudW9nnqCFFR9na8iRHxJM | 2026-11-30 | 061268316d | READY | 1 | SSO |
| dpl_5bTaCTeMaJAGJFJErYzVTBHhBasX | 2026-11-30 | 3752fd8bb9 | READY | 1 | SSO |
| dpl_DN5mP72ACSEJ86cjmzijSq2FGp93 | 2026-11-30 | 1a3fc4e195 | READY | 1 | SSO |
| dpl_DTbEL2CEFemWjLVCFSsmxs7QUjxa | 2026-11-30 | d5d97ee8fc | READY | 1 | SSO |
| dpl_2JAXvmqC8Tvq94WWj2ZPXDsMPF2M | 2026-11-30 | 70a4e994c0 | READY | 1 | SSO |
| dpl_CKYdBaxiE9V6WVnhWK8FcqQkAZ5u | 2026-11-30 | 80c6a1af01 | READY | 1 | SSO |
| dpl_D317Q5N3BFBRPhWM9WU87imHvdLk | 2026-11-30 | ad98c88964 | READY | 1 | SSO |
| dpl_Dmq3Hn5Yvk87oKicAunVVtq4M3h8 | 2026-11-30 | 172955afa7 | READY | 1 | SSO |
| dpl_49c9gYnAWpCZk8ocWgbnUQqqH1zg | 2026-11-30 | 2280114598 | ERROR | 1 | Sin prueba |
| dpl_C5HEW9SrX74kWVufjMDfzQxKC8xX | 2026-11-30 | 6bfa8cd4d6 | READY | 1 | SSO |
| dpl_3JWVvWAnbXghxQUca8j8VfyFdng9 | 2026-11-30 | 34fa057341 | READY | 1 | SSO |
| dpl_FpJopN9e4vQzabnR9buafMTEznLR | 2026-11-30 | 00c24b56a4 | READY | 1 | SSO |
| dpl_2jU63cmHipqP6otSc8BtyqREvcUX | 2026-11-30 | fefac20ed1 | READY | 1 | SSO |
| dpl_qaBAiFjwkKUPNPoXn7Q54QArZnve | 2026-11-30 | d6206f7a80 | READY | 1 | SSO |
| dpl_DJ49crMKMjewe4LSzF5Pq6Bgxkdm | 2026-11-30 | 6313e1ac48 | READY | 1 | SSO |
| dpl_53Qy2rtN3XgR1Szouobr6MBXtNub | 2026-11-30 | 17c97609f0 | READY | 1 | SSO |
| dpl_5eJsyqj1LryUtoP8rzThwzbzNpqh | 2026-11-29 | 6a51ad6011 | READY | 1 | SSO |
| dpl_FnJtJiiVNE8C39bQohv1hNSBVCV2 | 2026-11-29 | d1851611d6 | READY | 1 | SSO |
| dpl_9FrtfjZeEy78ZN3KLM8ZdeveZNZc | 2026-11-29 | 5db0b55234 | READY | 1 | SSO |
| dpl_7VnjoTzHH7o6SgfwmYDjRf3877To | 2026-11-29 | 206b8a29d5 | READY | 1 | SSO |
| dpl_5YZGQqernUCJYUgFuEaBwTCWKjwR | 2026-11-29 | 862b3abbf2 | READY | 1 | SSO |
| dpl_JAFkorVnUU2i23VSFEzjMqgUC2iq | 2026-11-29 | 313922ae81 | READY | 1 | SSO |
| dpl_42ZjWPR1g4Has1p6RYWXEyKRgnd4 | 2026-11-29 | 12483c3fd9 | READY | 1 | SSO |
| dpl_DKLgQoRtuvUd21Qng2U6JZxProFv | 2026-11-29 | 4749c45c3b | READY | 1 | SSO |
| dpl_7gUHL5tPD58SJWCJPFMK9MiZH9uZ | 2026-11-29 | 2691086e42 | READY | 1 | SSO |
| dpl_CfypEEtyrEUYRcKJsGQM5wSgqDvr | 2026-11-29 | 400f8f2a6e | READY | 1 | SSO |
| dpl_22QRRjDiu7NN3Vn2Kxwmd1DaFRY5 | 2026-11-29 | fd2336eee0 | READY | 1 | SSO |
| dpl_uHX7sdN6E3bcGSwTJArD3TuxukRk | 2026-11-29 | 45547987ce | READY | 1 | SSO |
| dpl_DCvJ3zxM6FeVdJ7TFDEFqJwa2smb | 2026-07-08 | fd551a453c | READY | 2 | SSO |
| dpl_BGFRR2BH6ucnkAV3DTD5deoKqDBY | 2026-04-28 | 4f4bcb12eb | READY | 2 | SSO |
