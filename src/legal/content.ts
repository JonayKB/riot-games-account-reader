import type { Lang } from '../i18n'

export type LegalDoc = 'notice' | 'privacy' | 'terms'

export const OWNER = 'JonayKB'
export const REPO_URL = 'https://github.com/JonayKB/riot-games-account-reader'
export const CONTACT_URL = `${REPO_URL}/issues`
export const SITE_URL = 'https://riot.jonaykb.com/'
export const YEAR = 2026
export const UPDATED = '2026-12-15'

/** Riot's required disclaimer for fan projects ("Legal Jibber Jabber"), kept verbatim in English. */
export const RIOT_DISCLAIMER =
  "Account Reader isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc."

interface Section {
  title: string
  body: string[]
}

interface LegalTexts {
  nav: Record<LegalDoc, string>
  back: string
  updated: string
  fallbackNote?: string
  docs: Record<LegalDoc, { title: string; sections: Section[] }>
}

const es: LegalTexts = {
  nav: { notice: 'Aviso legal', privacy: 'Privacidad', terms: 'Términos de uso' },
  back: 'Volver',
  updated: 'Última actualización',
  docs: {
    notice: {
      title: 'Aviso legal',
      sections: [
        {
          title: 'Titular',
          body: [
            `Account Reader es un proyecto personal y sin ánimo de lucro de ${OWNER}. Para cualquier consulta, abre una incidencia en el repositorio del proyecto: ${CONTACT_URL}.`,
            'El sitio no vende productos ni servicios, no muestra publicidad y no cobra por su uso.',
          ],
        },
        {
          title: 'Propiedad intelectual',
          body: [
            `© ${YEAR} ${OWNER}. Todos los derechos reservados. El código fuente, el diseño, los textos y la interfaz de este sitio están protegidos por la legislación de propiedad intelectual.`,
            'Puedes usar el sitio publicado para consultar tus propios datos. No está permitido copiar, modificar, redistribuir, publicar en otro dominio ni explotar comercialmente el código o el diseño, total o parcialmente, sin autorización previa y por escrito del titular. Que el código sea visible en GitHub no concede ninguna licencia.',
            'Las copias de este sitio alojadas fuera de la dirección oficial no están autorizadas. La dirección oficial es: ' + SITE_URL,
          ],
        },
        {
          title: 'Marcas de terceros',
          body: [
            RIOT_DISCLAIMER,
            'League of Legends, Teamfight Tactics, VALORANT, Legends of Runeterra, Wild Rift y 2XKO son marcas de Riot Games, Inc. Se mencionan solo para identificar el origen de los datos. El sitio no usa logotipos, ilustraciones ni otros recursos de Riot Games.',
          ],
        },
        {
          title: 'Responsabilidad',
          body: [
            'El sitio se ofrece tal cual, sin garantías de ningún tipo. Los datos se muestran como vienen en el archivo que te envía Riot Games; el titular no responde de su exactitud ni de las decisiones que tomes a partir de ellos.',
            'Los enlaces a sitios de terceros se incluyen por comodidad. El titular no controla su contenido.',
          ],
        },
        {
          title: 'Ley aplicable',
          body: ['Este aviso se rige por la legislación española. Si eres consumidor, conservas los derechos que te reconozca la ley de tu país de residencia.'],
        },
      ],
    },
    privacy: {
      title: 'Política de privacidad',
      sections: [
        {
          title: 'Resumen',
          body: [
            'Este sitio no recoge, no envía y no guarda tus datos personales. El zip que abres se lee en la memoria de tu navegador y desaparece al cerrar o recargar la pestaña.',
          ],
        },
        {
          title: 'Qué pasa con tu archivo',
          body: [
            'El archivo se descomprime y se procesa con JavaScript dentro de tu navegador. No se sube a ningún servidor, ni del titular ni de terceros, y el titular nunca tiene acceso a su contenido.',
            'Las exportaciones a CSV o JSON que hagas se generan también en tu navegador y se guardan solo donde tú decidas.',
          ],
        },
        {
          title: 'Cookies y almacenamiento local',
          body: [
            'El sitio no usa cookies ni herramientas de analítica, publicidad o seguimiento.',
            'Si eliges un idioma, se guarda esa preferencia (la clave «lang») en el almacenamiento local de tu navegador para recordarla en tu próxima visita. Es estrictamente necesaria para darte el servicio que pides y no contiene datos personales. Puedes borrarla desde los ajustes de tu navegador.',
            'Si añades una foto de perfil en el Wrapped, se guarda reducida en el almacenamiento local de tu navegador (la clave «avatar») y nunca se envía a ningún sitio. Puedes quitarla desde el propio Wrapped.',
            'Para que la web funcione sin conexión, tu navegador guarda una copia de los archivos del propio sitio (código, estilos, fuentes e imágenes de los juegos) en su caché mediante un service worker. Esa caché nunca contiene tu zip ni nada leído de él, y puedes borrarla desde los ajustes de tu navegador.',
          ],
        },
        {
          title: 'Alojamiento',
          body: [
            'El sitio está alojado en GitHub Pages (GitHub, Inc.). Como cualquier servidor web, GitHub puede registrar datos técnicos de la conexión, como tu dirección IP, para servir la página y por seguridad. Ese tratamiento lo hace GitHub conforme a su declaración de privacidad: https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement',
            'Las fuentes tipográficas van incluidas en el sitio.',
            'Para mostrar las imágenes de los aspectos, emotes y skins de armas que compraste, tu navegador las descarga de los servidores públicos de Riot Games (ddragon.leagueoflegends.com) de CommunityDragon (raw.communitydragon.org) y, para VALORANT, de valorant-api.com (media.valorant-api.com). Esas peticiones solo indican qué imagen se pide; no incluyen tu archivo ni tus datos de cuenta, aunque esos servidores verán tu dirección IP como cualquier web.',
          ],
        },
        {
          title: 'Datos de terceros',
          body: [
            'Tu exportación puede contener datos de otras personas, como nombres en chats o tickets. Úsalos solo para fines personales y legítimos y no los publiques.',
          ],
        },
        {
          title: 'Tus derechos',
          body: [
            'Como el titular no trata tus datos personales, no los puede consultar, corregir ni borrar. Para ejercer tus derechos sobre los datos que tiene Riot Games, dirígete a Riot Games según su aviso de privacidad: https://www.riotgames.com/en/privacy-notice',
            `Si tienes dudas sobre esta política, abre una incidencia en ${CONTACT_URL}. También puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es) o la autoridad de tu país.`,
          ],
        },
      ],
    },
    terms: {
      title: 'Términos de uso',
      sections: [
        {
          title: 'Uso permitido',
          body: [
            'Puedes usar el sitio de forma gratuita para consultar la exportación de datos de tu propia cuenta, o la de otra persona que te haya dado su permiso.',
            'No uses el sitio para acceder a datos ajenos sin permiso, para acosar a otras personas ni para cualquier fin ilegal.',
          ],
        },
        {
          title: 'Sin relación con Riot Games',
          body: [RIOT_DISCLAIMER],
        },
        {
          title: 'Sin garantías',
          body: [
            'El sitio se ofrece tal cual y puede contener errores o dejar de funcionar si Riot Games cambia el formato de sus exportaciones. En la medida en que la ley lo permita, el titular no responde de daños derivados de su uso.',
          ],
        },
        {
          title: 'Propiedad intelectual',
          body: [
            `El sitio y su código son propiedad de ${OWNER}. Usarlo no te da ningún derecho sobre ellos. Consulta el aviso legal para más detalles.`,
          ],
        },
        {
          title: 'Cambios',
          body: ['Estos términos pueden cambiar. La fecha de la última actualización aparece arriba.'],
        },
      ],
    },
  },
}

const en: LegalTexts = {
  nav: { notice: 'Legal notice', privacy: 'Privacy', terms: 'Terms of use' },
  back: 'Back',
  updated: 'Last updated',
  fallbackNote: 'If the English and Spanish versions differ, the Spanish version prevails.',
  docs: {
    notice: {
      title: 'Legal notice',
      sections: [
        {
          title: 'Owner',
          body: [
            `Account Reader is a personal, non-profit project by ${OWNER}. For any question, open an issue in the project repository: ${CONTACT_URL}.`,
            'The site sells no products or services, shows no ads and is free to use.',
          ],
        },
        {
          title: 'Intellectual property',
          body: [
            `© ${YEAR} ${OWNER}. All rights reserved. The source code, design, text and interface of this site are protected by intellectual property law.`,
            'You may use the published site to view your own data. You may not copy, modify, redistribute, publish on another domain or commercially exploit the code or design, in whole or in part, without the owner’s prior written permission. The code being visible on GitHub grants no licence.',
            'Copies of this site hosted outside the official address are not authorised. The official address is: ' + SITE_URL,
          ],
        },
        {
          title: 'Third-party trademarks',
          body: [
            RIOT_DISCLAIMER,
            'League of Legends, Teamfight Tactics, VALORANT, Legends of Runeterra, Wild Rift and 2XKO are trademarks of Riot Games, Inc. They are named only to identify where the data comes from. The site uses no Riot Games logos, artwork or other assets.',
          ],
        },
        {
          title: 'Liability',
          body: [
            'The site is provided as is, without warranties of any kind. Data is shown as it appears in the file Riot Games sends you; the owner is not responsible for its accuracy or for decisions you make based on it.',
            'Links to third-party sites are provided for convenience. The owner does not control their content.',
          ],
        },
        {
          title: 'Governing law',
          body: ['This notice is governed by Spanish law. If you are a consumer, you keep any rights granted by the law of your country of residence.'],
        },
      ],
    },
    privacy: {
      title: 'Privacy policy',
      sections: [
        {
          title: 'Summary',
          body: [
            'This site does not collect, send or store your personal data. The zip you open is read in your browser’s memory and is gone when you close or reload the tab.',
          ],
        },
        {
          title: 'What happens to your file',
          body: [
            'The file is unzipped and processed with JavaScript inside your browser. It is never uploaded to any server, the owner’s or anyone else’s, and the owner never has access to its contents.',
            'CSV or JSON exports you make are also generated in your browser and saved only where you choose.',
          ],
        },
        {
          title: 'Cookies and local storage',
          body: [
            'The site uses no cookies and no analytics, advertising or tracking tools.',
            'If you pick a language, that preference (the “lang” key) is saved in your browser’s local storage so it is remembered next time. It is strictly necessary to provide the service you ask for and holds no personal data. You can delete it in your browser settings.',
            'If you add a profile photo in Wrapped, a reduced copy is saved in your browser’s local storage (the “avatar” key) and is never sent anywhere. You can remove it from Wrapped itself.',
            'So the site works offline, your browser keeps a copy of the site’s own files (code, styles, fonts and game images) in its cache through a service worker. That cache never holds your zip or anything read from it, and you can clear it in your browser settings.',
          ],
        },
        {
          title: 'Hosting',
          body: [
            'The site is hosted on GitHub Pages (GitHub, Inc.). Like any web server, GitHub may log technical connection data, such as your IP address, to serve the page and for security. GitHub handles that under its privacy statement: https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement',
            'Fonts are bundled with the site.',
            'To show the skins, emotes and weapon skins you bought, your browser downloads their pictures from Riot Games’ public servers (ddragon.leagueoflegends.com) CommunityDragon (raw.communitydragon.org) and, for VALORANT, valorant-api.com (media.valorant-api.com). Those requests only name the picture requested; they never include your file or account data, although those servers see your IP address like any website.',
          ],
        },
        {
          title: 'Third-party data',
          body: [
            'Your export may contain other people’s data, such as names in chats or tickets. Use it only for personal, legitimate purposes and do not publish it.',
          ],
        },
        {
          title: 'Your rights',
          body: [
            'Because the owner does not process your personal data, the owner cannot access, correct or delete it. To exercise your rights over the data Riot Games holds, contact Riot Games as described in its privacy notice: https://www.riotgames.com/en/privacy-notice',
            `If you have questions about this policy, open an issue at ${CONTACT_URL}. You can also complain to the Spanish Data Protection Agency (www.aepd.es) or the authority in your country.`,
          ],
        },
      ],
    },
    terms: {
      title: 'Terms of use',
      sections: [
        {
          title: 'Permitted use',
          body: [
            'You may use the site free of charge to view the data export of your own account, or that of someone who has given you permission.',
            'Do not use the site to access other people’s data without permission, to harass anyone or for any unlawful purpose.',
          ],
        },
        {
          title: 'Not affiliated with Riot Games',
          body: [RIOT_DISCLAIMER],
        },
        {
          title: 'No warranty',
          body: [
            'The site is provided as is and may contain errors or stop working if Riot Games changes its export format. To the extent permitted by law, the owner is not liable for damages arising from its use.',
          ],
        },
        {
          title: 'Intellectual property',
          body: [`The site and its code belong to ${OWNER}. Using it gives you no rights over them. See the legal notice for details.`],
        },
        {
          title: 'Changes',
          body: ['These terms may change. The date of the last update is shown above.'],
        },
      ],
    },
  },
}

const fallback = (nav: LegalTexts['nav'], back: string, updated: string, note: string): LegalTexts => ({ ...en, nav, back, updated, fallbackNote: note })

export const LEGAL: Record<Lang, LegalTexts> = {
  es,
  en,
  fr: fallback(
    { notice: 'Mentions légales', privacy: 'Confidentialité', terms: 'Conditions d’utilisation' },
    'Retour',
    'Dernière mise à jour',
    'Les textes juridiques sont disponibles en espagnol et en anglais. La version espagnole fait foi.',
  ),
  de: fallback(
    { notice: 'Impressum', privacy: 'Datenschutz', terms: 'Nutzungsbedingungen' },
    'Zurück',
    'Zuletzt aktualisiert',
    'Die Rechtstexte gibt es auf Spanisch und Englisch. Maßgeblich ist die spanische Fassung.',
  ),
  pt: fallback(
    { notice: 'Aviso legal', privacy: 'Privacidade', terms: 'Termos de uso' },
    'Voltar',
    'Última atualização',
    'Os textos legais estão disponíveis em espanhol e inglês. Prevalece a versão em espanhol.',
  ),
}
