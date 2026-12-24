# Dominio propio

La web vive en `https://frozono9.github.io/hieroglyphs/`. Con un dominio, los enlaces que se comparten son cortos, `app-ads.txt` tiene sitio y la dirección no depende de GitHub.

**Nombre:** `jeroglificos834.com`. El 24 de diciembre de 2026 no constaba registrado.

## 1. Comprarlo

En cualquier registrador (Cloudflare, Porkbun, Namecheap…). Son unos 10 € al año. Activa la renovación automática: si caduca, dejan de funcionar los enlaces de la app.

## 2. DNS

En el panel del registrador:

| Tipo | Nombre | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | frozono9.github.io |

Son las direcciones de [GitHub Pages](https://docs.github.com/es/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Compruébalas el día que lo hagas.

## 3. GitHub

1. En *Settings → Pages* del repositorio, escribe el dominio en *Custom domain* y guarda.
2. Cuando deje, marca *Enforce HTTPS*. El certificado puede tardar hasta un día.

La dirección antigua redirige sola a la nueva.

**Las partidas de la web no se mudan solas.** Se guardan en el navegador de cada dirección, así que quien juegue en la antigua empezará de cero en la nueva. Por eso conviene hacerlo antes de anunciar el juego. Las apps no se ven afectadas.

## 4. Código

1. Cambia `PUBLIC_WEB_URL` en `src/lib/site.ts`, con la barra final: `https://jeroglificos834.com/`.
2. Haz que `scripts/build-pages.mjs` escriba `dist-pages/app-ads.txt` con esta línea:

   ```
   google.com, pub-5200883175618387, DIRECT, f08c47fec0942fa0
   ```

3. Cambia los enlaces del README. El código QR (`assets/jugar.png`) sigue funcionando gracias a la redirección.
4. Publica la web y sube versiones nuevas de las apps.

## 5. Tiendas y AdMob

- **App Store Connect:** URL de marketing y de privacidad.
- **Google Play:** web y política de privacidad.
- **AdMob:** lee `app-ads.txt` en el dominio de la ficha. Puede tardar un día.
