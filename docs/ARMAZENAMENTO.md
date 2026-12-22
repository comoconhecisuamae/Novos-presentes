# Ligar o envio de fotos e MP3 (Supabase, grátis)

Sem isto o criador funciona, só que sem fotos e MP3 (o YouTube continua valendo).
O link do presente leva só o nome dos arquivos; os arquivos ficam num balde público.

1. Crie uma conta em https://supabase.com e um projeto novo.
2. **Storage > New bucket**: nome `presentes`, marque **Public bucket**.
   Em *Restrict file size* coloque 50 MB, e em *Allowed MIME types*:
   `image/jpeg,image/png,image/webp,image/gif,audio/mpeg,audio/mp4,audio/ogg,audio/wav`
3. **SQL Editor**, rode (deixa qualquer visitante enviar, mas não apagar nem trocar):

   ```sql
   create policy "enviar para o balde presentes"
   on storage.objects for insert to anon
   with check (bucket_id = 'presentes');
   ```
4. **Project Settings > API**: copie *Project URL* e a chave *anon public*.
5. Em `presente.config.js` preencha:

   ```js
   armazenamento: { url: 'https://SEU-PROJETO.supabase.co', anonKey: 'SUA_CHAVE_ANON', bucket: 'presentes' },
   ```

A chave `anon` é pública por natureza e pode ficar no site. O que protege o balde são
a política acima, o limite de tamanho e os tipos de arquivo permitidos.

**Privacidade:** quem tiver o link de um presente consegue ver as fotos. Os arquivos não
são apagados sozinhos; remova-os pelo painel do Supabase quando quiser.
