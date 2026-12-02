// Textes juridiques du site, repris de la version publiée (fr-CH).
// Chaque section : un titre (h2) et une liste de blocs (paragraphe, liste ou tableau).

export type LegalBlock =
  | { p: string; lead?: boolean }
  | { ul: string[] }
  | { table: { head: string[]; rows: string[][] }; cols3?: boolean };

export type LegalSection = { h: string; hid?: string; blocks: LegalBlock[] };

export const LEGAL_UPDATED = "Dernière mise à jour : 01.11.2026";
export const CLIENT_TERMS_VERSION = "Version 1.0";

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    "h": "Introduction",
    "blocks": [
      {
        "p": "L-GROUP Sàrl (« L-Group » ou « nous ») accorde une grande importance à la protection de vos données. Cette politique explique quelles données nous collectons sur le site l-group.ch et dans l'espace client, pourquoi nous les utilisons, avec qui nous les partageons, combien de temps nous les gardons et quels sont vos droits."
      }
    ]
  },
  {
    "h": "1. Responsable du traitement",
    "blocks": [
      {
        "p": "Le responsable du traitement est L-GROUP Sàrl, Route du Grand-St-Bernard 21, 1921 Martigny-Croix, Suisse. Pour toute question sur vos données, écrivez à contact@l-group.ch ou appelez le 022 782 68 71, du lundi au vendredi de 8 h à 17 h."
      },
      {
        "p": "Nous appliquons la loi fédérale sur la protection des données (LPD). Certains de nos clients sont établis dans l'Union européenne. Pour cette raison, nous appliquons aussi le règlement général sur la protection des données (RGPD), à tous nos clients, quel que soit leur domicile. Quand les deux textes prévoient des règles différentes, nous appliquons toujours la plus protectrice pour vous."
      }
    ]
  },
  {
    "h": "2. Données que nous collectons",
    "blocks": [
      {
        "p": "Nous collectons uniquement les données utiles pour vous proposer une surface professionnelle. Nous ne vous demandons ni votre date de naissance, ni votre situation familiale, ni vos revenus."
      },
      {
        "table": {
          "head": [
            "Quand",
            "Données"
          ],
          "rows": [
            [
              "Création d'un compte client",
              "Prénom, nom, adresse e-mail et mot de passe. Société, si vous l'indiquez (facultative). Le mot de passe est enregistré sous une forme qui ne permet pas de le relire."
            ],
            [
              "Demande pour un bien",
              "Vos coordonnées, le bien concerné, votre cahier des charges technique (surface, budget, hauteur sous plafond, quais de chargement, accès poids lourds, date d'emménagement) et votre message."
            ],
            [
              "Formulaire de contact",
              "Nom et prénom, adresse e-mail, téléphone si vous l'indiquez et votre message."
            ],
            [
              "Inscription à la newsletter",
              "Adresse e-mail, date et heure de votre inscription."
            ],
            [
              "Suivi de votre dossier",
              "Adresse postale, téléphone, mobile, deuxième adresse e-mail, vos rôles (prospect, locataire, propriétaire, acquéreur), vos cahiers des charges, l'historique de nos échanges et les documents liés à un bail ou à une vente."
            ],
            [
              "Connexion et sécurité",
              "Date et heure de vos connexions, adresse IP et journal des consultations et modifications de vos données par l'agence."
            ]
          ]
        },
        "cols3": false
      },
      {
        "p": "Si vous étiez déjà client de L-Group, nous avons repris de notre ancien outil uniquement vos coordonnées, vos rôles, la date de votre inscription, la date de votre dernière activité et vos critères de recherche. Nous n'avons pas repris les autres informations, ni les contacts sans activité depuis plus de trois ans. Vous pouvez vous opposer à cette reprise à tout moment (section 6)."
      }
    ]
  },
  {
    "h": "3. Pourquoi nous utilisons vos données",
    "blocks": [
      {
        "table": {
          "head": [
            "Ce que nous faisons",
            "Sur quelle base"
          ],
          "rows": [
            [
              "Répondre à votre demande ou à votre message et organiser une visite",
              "Les mesures que vous nous demandez avant un contrat"
            ],
            [
              "Vous proposer des surfaces qui correspondent à vos cahiers des charges",
              "Les mesures que vous nous demandez avant un contrat"
            ],
            [
              "Gérer votre location, votre achat ou le bien que vous nous confiez",
              "Le contrat et nos obligations légales"
            ],
            [
              "Reprendre vos données de notre ancien outil lors du passage à la nouvelle plateforme",
              "Notre intérêt légitime à poursuivre la relation que nous avons avec vous"
            ],
            [
              "Vous envoyer la newsletter des nouvelles surfaces, générale ou adaptée à votre profil (prospect, locataire, acquéreur, propriétaire) et à vos cahiers des charges",
              "Votre consentement, que vous pouvez retirer à tout moment"
            ],
            [
              "Protéger le site et vos données (connexions, journal des accès)",
              "Notre intérêt légitime à assurer la sécurité"
            ],
            [
              "Établir des statistiques sur les demandes, sans nom",
              "Notre intérêt légitime à améliorer nos services"
            ]
          ]
        },
        "cols3": false
      },
      {
        "p": "Nous ne vendons pas vos données. Si vous êtes abonné à la newsletter, nous pouvons choisir les surfaces envoyées selon votre profil et vos cahiers des charges, avec votre consentement. Nous n'utilisons pas vos données pour une autre publicité ciblée. Aucune décision n'est prise automatiquement à votre sujet. La plateforme peut suggérer des biens qui correspondent à vos critères, mais c'est toujours une personne de l'agence qui décide de vous les proposer."
      }
    ]
  },
  {
    "h": "4. Qui reçoit vos données",
    "blocks": [
      {
        "p": "Vos données sont traitées par les collaborateurs de L-Group autorisés. Chacun n'accède qu'aux données dont il a besoin. Nous faisons aussi appel aux prestataires suivants, liés par un contrat et un engagement de confidentialité."
      },
      {
        "table": {
          "head": [
            "Prestataire",
            "Pays",
            "Rôle"
          ],
          "rows": [
            [
              "Infomaniak Network SA",
              "Suisse",
              "Hébergement du site, de la base de données, de la messagerie et des sauvegardes (Swiss Backup)."
            ],
            [
              "Prestataire de maintenance",
              "Suisse",
              "Maintenance technique du site. Il n'accède aux données que si c'est nécessaire pour son travail."
            ],
            [
              "Mailchimp (Intuit Inc.)",
              "États‑Unis",
              "Envoi de la newsletter. Reçoit l'adresse e-mail des abonnés et, pour une newsletter ciblée, leur profil (prospect, locataire, acquéreur ou propriétaire). Le suivi des ouvertures et des clics proposé par Mailchimp est désactivé. Intuit est certifié au Data Privacy Framework, reconnu par la Suisse et par l'Union européenne."
            ],
            [
              "Fondation OpenStreetMap",
              "Royaume‑Uni",
              "Affichage de la carte des biens. La carte s'affiche dès l'ouverture de la page, car elle sert à la recherche des biens. Votre navigateur charge alors les fonds de carte depuis ses serveurs, qui reçoivent votre adresse IP. La Suisse et l'Union européenne reconnaissent que le Royaume-Uni protège les données de façon adéquate."
            ]
          ]
        },
        "cols3": true
      },
      {
        "p": "Nous transmettons vos données à une autorité uniquement si la loi nous y oblige."
      }
    ]
  },
  {
    "h": "5. Durée de conservation",
    "blocks": [
      {
        "table": {
          "head": [
            "Situation",
            "Ce que nous faisons"
          ],
          "rows": [
            [
              "Vous avez une relation active avec nous : demande, visite, connexion, bail, vente ou bien confié en cours",
              "Nous gardons vos données tant que dure la relation."
            ],
            [
              "Trois ans se sont écoulés depuis votre dernière interaction, sans lien en cours",
              "Nous supprimons votre nom et vos coordonnées. Vos demandes sont gardées sans nom, pour des statistiques."
            ],
            [
              "Documents liés à un bail ou à une vente",
              "Nous les gardons 10 ans après la fin du bail ou de la vente, comme l'exige la loi, puis nous les supprimons."
            ],
            [
              "Journal des connexions et des accès (adresse IP, date et heure)",
              "Nous le gardons 12 mois, puis nous le supprimons."
            ],
            [
              "Newsletter",
              "Votre adresse est gardée jusqu'à votre désinscription."
            ],
            [
              "Clôture de votre compte",
              "Nous supprimons votre nom et vos coordonnées, sauf les documents que la loi nous oblige à garder."
            ]
          ]
        },
        "cols3": false
      },
      {
        "p": "Les données supprimées disparaissent aussi de nos sauvegardes lorsque celles-ci sont renouvelées, au plus tard 30 jours après leur suppression."
      }
    ]
  },
  {
    "h": "6. Sécurité et vos droits",
    "blocks": [
      {
        "p": "Le site et ses sauvegardes sont hébergés en Suisse. Les échanges sont chiffrés (HTTPS) et les mots de passe ne sont jamais enregistrés en clair. Tous les comptes, y compris le vôtre, sont protégés par une double authentification. Les accès de l'agence sont limités au nécessaire et chaque consultation de vos données est inscrite dans un journal."
      },
      {
        "p": "Si une violation de la sécurité présente un risque pour vous, nous l'annonçons au Préposé fédéral à la protection des données et à la transparence (PFPDT) au plus tard 72 heures après l'avoir découverte. Si vous habitez dans l'Union européenne, nous l'annonçons aussi à l'autorité de votre pays. Nous vous informons directement si le risque est élevé ou si c'est nécessaire pour vous protéger, par exemple pour que vous changiez votre mot de passe."
      },
      {
        "p": "Vous pouvez à tout moment :", "lead": true
      },
      {
        "ul": [
          "savoir si nous traitons des données vous concernant et en recevoir une copie,",
          "faire corriger des données inexactes ou incomplètes,",
          "demander la suppression de vos données, sauf celles que la loi nous oblige à garder,",
          "recevoir vos données dans un fichier lisible (CSV, qui s'ouvre dans Excel) ou demander qu'on les transmette à une autre entreprise,",
          "vous opposer à un traitement ou demander qu'il soit limité,",
          "retirer votre consentement, par exemple pour la newsletter. Le retrait ne remet pas en cause ce qui a été fait avant."
        ]
      },
      {
        "p": "Pour exercer vos droits, écrivez à contact@l-group.ch. Si vous avez un compte, vous pouvez aussi modifier vos informations dans « Mon profil » et cliquer sur « Demander l'export de mes données ». Nous vérifions votre identité avant de répondre, pour ne jamais transmettre vos données à quelqu'un d'autre. Nous répondons gratuitement, dans les 30 jours. Si votre demande est très complexe, nous vous prévenons dans ce délai, avec la raison, et nous vous répondons au plus tard trois mois après la réception de votre demande."
      },
      {
        "p": "Si vous estimez que vos droits ne sont pas respectés, vous pouvez vous adresser au Préposé fédéral à la protection des données et à la transparence (PFPDT, www.edoeb.admin.ch). Si vous habitez dans l'Union européenne, vous pouvez aussi contacter l'autorité de protection des données de votre pays."
      }
    ]
  },
  {
    "h": "7. Cookies",
    "blocks": [
      {
        "p": "Un cookie est un petit fichier que votre navigateur enregistre. Notre site utilise uniquement les éléments nécessaires à son fonctionnement. Ils ne servent pas à vous suivre."
      },
      {
        "table": {
          "head": [
            "Élément",
            "À quoi il sert",
            "Durée"
          ],
          "rows": [
            [
              "Session",
              "Garde votre connexion ouverte pendant votre visite.",
              "2 heures sans activité"
            ],
            [
              "Protection des formulaires",
              "Empêche qu'un autre site envoie un formulaire à votre place.",
              "2 heures"
            ],
            [
              "Fermeture du bandeau",
              "Retient que vous avez fermé le bandeau d'information, pour ne pas l'afficher à chaque page.",
              "12 mois"
            ]
          ]
        },
        "cols3": true
      },
      {
        "p": "Nous n'utilisons aucun cookie de statistiques ou de publicité. Si nous en ajoutons un jour, il ne sera déposé qu'avec votre accord, que vous pourrez donner ou refuser aussi facilement, et il sera ajouté à cette liste. La carte des biens est chargée depuis les serveurs d'OpenStreetMap dès son affichage (section 4). Elle n'utilise jamais votre géolocalisation."
      }
    ],
    "hid": "cookies"
  },
  {
    "h": "8. Modifications",
    "blocks": [
      {
        "p": "Nous pouvons adapter cette politique, par exemple si nous ajoutons un service. La version en vigueur est celle publiée sur cette page, avec sa date de mise à jour. Si un changement important vous concerne, nous vous prévenons par e-mail ou dans votre espace client."
      }
    ]
  }
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    "h": "1. Objet",
    "blocks": [
      {
        "p": "Ces conditions s'appliquent à toute personne qui utilise le site l-group.ch, exploité par L-GROUP Sàrl (« L-Group »). En utilisant le site, vous les acceptez. La consultation du site et des annonces est gratuite et ne demande pas de compte."
      },
      {
        "p": "Si vous avez un espace client, ses conditions d'utilisation s'appliquent en plus de celles-ci. En cas de contradiction, les conditions de l'espace client prévalent pour tout ce qui concerne l'espace client."
      }
    ]
  },
  {
    "h": "2. Informations sur les biens",
    "blocks": [
      {
        "p": "Les informations sur les biens (surfaces, prix, plans, photos, disponibilités) sont données à titre indicatif, d'après les informations transmises par les propriétaires. Elles ne constituent pas une offre ferme. Un bien peut être loué ou vendu avant que son annonce soit retirée. Les plans de certains biens ne sont pas publiés : ils sont disponibles sur demande. Seul un contrat signé engage L-Group et ses mandants."
      }
    ]
  },
  {
    "h": "3. Demandes et contact",
    "blocks": [
      {
        "p": "Pour envoyer une demande pour un bien, vous créez un compte client avec votre nom, votre adresse e-mail et un mot de passe. Le formulaire de contact et l'inscription à la newsletter ne demandent pas de compte. Vous vous engagez à donner des informations exactes et à n'envoyer une demande qu'en votre nom ou au nom d'une entreprise que vous représentez."
      },
      {
        "p": "L-Group répond aux demandes pendant ses heures d'ouverture, du lundi au vendredi de 8 h à 17 h. Envoyer une demande ne réserve pas le bien et n'engage ni vous ni L-Group."
      }
    ]
  },
  {
    "h": "4. Utilisations interdites",
    "blocks": [
      {
        "p": "Il est interdit :"
      },
      {
        "ul": [
          "de copier les annonces ou les contenus du site de façon systématique, notamment avec des programmes automatiques,",
          "de tenter de contourner les protections du site ou d'accéder aux données d'une autre personne,",
          "d'envoyer des informations fausses, des contenus illicites ou des messages publicitaires par les formulaires,",
          "d'utiliser le site d'une façon qui peut perturber son fonctionnement."
        ]
      },
      {
        "p": "En cas d'abus, L-Group peut bloquer l'accès au site ou aux formulaires."
      }
    ]
  },
  {
    "h": "5. Disponibilité",
    "blocks": [
      {
        "p": "L-Group fait son possible pour que le site soit accessible en tout temps, mais ne peut pas le garantir. Le site peut être interrompu pour une maintenance ou une mise à jour."
      }
    ]
  },
  {
    "h": "6. Responsabilité",
    "blocks": [
      {
        "p": "Dans les limites de la loi, L-Group ne répond pas des dommages causés par une interruption du site, par une erreur dans les informations indicatives sur les biens ou par l'utilisation d'un site vers lequel le site renvoie. La responsabilité de L-Group en cas de faute grave ou intentionnelle est réservée."
      }
    ]
  },
  {
    "h": "7. Données personnelles et cookies",
    "blocks": [
      {
        "p": "Le traitement de vos données personnelles et les cookies utilisés sont décrits dans la politique de confidentialité, accessible depuis toutes les pages du site. L-Group applique la LPD et le RGPD à tous ses clients et, quand les deux textes diffèrent, la règle la plus protectrice pour vous."
      }
    ]
  },
  {
    "h": "8. Modification des conditions",
    "blocks": [
      {
        "p": "L-Group peut modifier ces conditions, par exemple quand le site évolue. La version en vigueur est celle publiée sur cette page, avec sa date."
      }
    ]
  },
  {
    "h": "9. Droit applicable et for",
    "blocks": [
      {
        "p": "Le droit suisse s'applique. Le for est à Martigny, sous réserve des fors que la loi impose."
      }
    ]
  },
  {
    "h": "10. Nullité partielle",
    "blocks": [
      {
        "p": "Si une disposition de ces conditions est nulle ou ne peut pas être appliquée, les autres dispositions restent valables. La disposition concernée est remplacée par une règle valable qui se rapproche le plus possible de son but."
      }
    ]
  }
];

export const LEGAL_NOTICE_SECTIONS: LegalSection[] = [
  {
    "h": "1. Éditeur du site",
    "blocks": [
      {
        "p": "Le site l-group.ch est édité par L-GROUP Sàrl, Route du Grand-St-Bernard 21, 1921 Martigny-Croix, Suisse, inscrite au registre du commerce du canton du Valais. Vous pouvez nous joindre à contact@l-group.ch ou au 022 782 68 71, du lundi au vendredi de 8 h à 17 h."
      }
    ]
  },
  {
    "h": "2. Hébergement",
    "blocks": [
      {
        "p": "Le site, sa base de données et ses sauvegardes sont hébergés en Suisse par Infomaniak Network SA, Rue Eugène-Marziano 25, 1227 Les Acacias (Genève), Suisse, www.infomaniak.com."
      }
    ]
  },
  {
    "h": "3. Conception et réalisation",
    "blocks": [
      {
        "p": "Le site a été conçu et développé dans le cadre d'un projet de développement sur mandat de la filière Informatique de gestion de la Haute école de gestion de Genève (HEG-Genève). Le code et les droits sur le site appartiennent à L-Group."
      }
    ]
  },
  {
    "h": "4. Crédits",
    "blocks": [
      {
        "ul": [
          "Photos et plans des biens : L-Group et ses mandants, sauf mention contraire sur l'annonce.",
          "Carte des biens : © les contributeurs d'OpenStreetMap, données disponibles sous licence ODbL."
        ]
      }
    ]
  },
  {
    "h": "5. Propriété intellectuelle",
    "blocks": [
      {
        "p": "Les contenus du site (textes, logo, photos, plans, documents et mise en page) appartiennent à L-Group ou à ses mandants, ou sont utilisés avec l'accord de leurs titulaires. Ils sont protégés par le droit d'auteur et, pour le logo et le nom L-Group, par le droit des marques."
      },
      {
        "p": "Vous pouvez les consulter et les télécharger pour votre usage personnel ou pour celui de votre entreprise, par exemple pour étudier une surface. Vous ne pouvez pas les reproduire, les modifier, les publier ni les diffuser, en tout ou en partie, sans l'accord écrit de L-Group. Vous pouvez en revanche partager le lien d'une annonce."
      }
    ]
  },
  {
    "h": "6. Liens vers d'autres sites",
    "blocks": [
      {
        "p": "Le site contient des liens vers d'autres sites, par exemple OpenStreetMap. L-Group ne contrôle pas ces sites et n'est pas responsable de leur contenu ni de la façon dont ils traitent vos données."
      }
    ]
  },
  {
    "h": "7. Protection des données",
    "blocks": [
      {
        "p": "Le traitement de vos données personnelles et l'utilisation des cookies sont décrits dans la politique de confidentialité, accessible depuis toutes les pages du site. Pour toute question sur vos données, écrivez à contact@l-group.ch."
      }
    ]
  }
];

export const CLIENT_TERMS_SECTIONS: LegalSection[] = [
  {
    "h": "1. Objet et acceptation",
    "blocks": [
      {
        "p": "Ces conditions règlent l'accès à l'espace client du site l-group.ch et son utilisation. Le site est exploité par L-GROUP Sàrl (« L-Group »), joignable à contact@l-group.ch. Elles complètent les conditions d'utilisation du site, qui s'appliquent aussi à l'espace client. En cas de contradiction, les présentes conditions prévalent. En créant votre compte, vous acceptez ces conditions en cochant la case prévue à cet effet. L'espace client est gratuit."
      }
    ]
  },
  {
    "h": "2. Création du compte",
    "blocks": [
      {
        "p": "Vous créez votre compte avec votre prénom, votre nom et votre adresse e-mail, puis vous choisissez un mot de passe. Votre société est facultative. Le compte est activé quand vous confirmez votre adresse avec le lien reçu par e-mail. Si votre adresse est déjà connue de L-Group, le compte est rattaché à votre dossier existant."
      },
      {
        "p": "Vous vous engagez à donner des informations exactes et à les tenir à jour dans « Mon profil ». Un compte correspond à une seule personne. Si plusieurs personnes de votre entreprise ont besoin d'un accès, chacune crée son propre compte."
      }
    ]
  },
  {
    "h": "3. Connexion et sécurité",
    "blocks": [
      {
        "p": "Votre accès est personnel et vous ne pouvez pas le prêter. Votre mot de passe doit contenir au moins 10 caractères, avec une majuscule, une minuscule, un chiffre et un caractère spécial. La connexion se fait en deux étapes : après votre mot de passe, vous saisissez un code à six chiffres reçu par e-mail ou affiché dans votre application d'authentification."
      },
      {
        "p": "Si vous avez oublié votre mot de passe, cliquez sur « Mot de passe oublié » sur la page de connexion. Vous recevez par e-mail un lien, valable pour une durée limitée, qui vous permet d'en choisir un nouveau. Si vous avez perdu l'accès à votre application d'authentification, par exemple après un changement de téléphone, contactez L-Group à contact@l-group.ch. Après avoir vérifié votre identité, L-Group réinitialise votre second facteur et vous en configurez un nouveau à votre prochaine connexion."
      },
      {
        "p": "Gardez votre mot de passe secret et ne l'utilisez pas sur d'autres sites. Si vous pensez que quelqu'un utilise votre compte, changez votre mot de passe et prévenez L-Group sans attendre à contact@l-group.ch. L-Group ne vous demandera jamais votre mot de passe ni votre code, ni par e-mail ni par téléphone."
      }
    ]
  },
  {
    "h": "4. Contenu de l'espace client",
    "blocks": [
      {
        "p": "Vous voyez uniquement les informations qui vous concernent. Les rubriques affichées dépendent de votre situation."
      },
      {
        "table": {
          "head": [
            "Rubrique",
            "Ce que vous y trouvez"
          ],
          "rows": [
            [
              "Mes demandes",
              "Vos demandes et leur statut : en cours, traitée ou refusée."
            ],
            [
              "Mes cahiers des charges",
              "Vos critères de recherche. Vous pouvez en avoir plusieurs, par exemple un pour un dépôt et un pour des bureaux."
            ],
            [
              "Mes biens confiés",
              "Pour les propriétaires : le bien confié à L-Group et sa situation (disponible, loué ou vendu)."
            ],
            [
              "Mes dossiers et documents",
              "Pour les locataires et les acquéreurs : le bien loué ou acheté et les documents que L-Group a rendus visibles pour vous."
            ],
            [
              "Mon profil",
              "Vos coordonnées, votre mot de passe, votre abonnement à la newsletter et la demande d'export de vos données."
            ]
          ]
        },
        "cols3": false
      },
      {
        "p": "Les documents internes de l'agence ne sont jamais visibles depuis l'espace client."
      }
    ]
  },
  {
    "h": "5. Informations que vous renseignez",
    "blocks": [
      {
        "p": "Vous êtes responsable de l'exactitude de vos coordonnées et de vos cahiers des charges. L-Group les utilise pour traiter vos demandes et vous proposer des surfaces adaptées. L-Group peut aussi les compléter ou les corriger, par exemple après un échange avec vous. Vous voyez toujours la version à jour dans votre espace."
      }
    ]
  },
  {
    "h": "6. Documents mis à votre disposition",
    "blocks": [
      {
        "p": "Les documents mis à votre disposition sont réservés à votre usage et à celui de votre entreprise, dans le cadre de votre relation avec L-Group. Vous pouvez les télécharger, mais pas les modifier. Si vous recevez un document qui ne vous concerne pas, prévenez L-Group et ne le transmettez à personne. Les règles sur la propriété intellectuelle des mentions légales s'appliquent aussi à ces documents."
      }
    ]
  },
  {
    "h": "7. Utilisations interdites",
    "blocks": [
      {
        "p": "En plus des utilisations interdites sur tout le site, il est interdit de chercher à accéder aux données d'une autre personne, d'utiliser l'espace client avec des programmes automatiques ou d'y envoyer des contenus illicites."
      }
    ]
  },
  {
    "h": "8. Disponibilité",
    "blocks": [
      {
        "p": "L-Group fait son possible pour que l'espace client soit accessible en tout temps, mais ne peut pas le garantir. L'espace client peut être interrompu pour une maintenance. Dans la mesure du possible, L-Group l'annonce à l'avance."
      }
    ]
  },
  {
    "h": "9. Responsabilité",
    "blocks": [
      {
        "p": "L-Group protège l'espace client avec des mesures adaptées, notamment la double authentification, le chiffrement des échanges et un hébergement en Suisse. Dans les limites de la loi, L-Group ne répond pas des dommages causés par une interruption du service, par une utilisation de votre compte due à votre négligence ou par une erreur dans les informations indicatives. La responsabilité de L-Group en cas de faute grave ou intentionnelle est réservée."
      }
    ]
  },
  {
    "h": "10. Clôture du compte",
    "blocks": [
      {
        "p": "Vous pouvez demander la clôture de votre compte à tout moment en écrivant à contact@l-group.ch. L-Group peut aussi clôturer un compte en cas d'abus ou quand la relation est terminée, en vous prévenant. Après la clôture, vos données sont supprimées ou conservées comme le prévoit la politique de confidentialité. Les documents liés à un bail ou à une vente sont gardés jusqu'à la fin du délai légal."
      }
    ]
  },
  {
    "h": "11. Données personnelles",
    "blocks": [
      {
        "p": "Le traitement de vos données personnelles est décrit dans la politique de confidentialité, accessible depuis toutes les pages du site. Vous y trouverez notamment vos droits et la façon de les exercer."
      }
    ]
  },
  {
    "h": "12. Modification des conditions",
    "blocks": [
      {
        "p": "L-Group peut modifier ces conditions, par exemple quand l'espace client évolue. Les modifications importantes vous sont annoncées par e-mail ou dans votre espace au moins 30 jours avant leur entrée en vigueur. Lors de votre première connexion après cette date, la nouvelle version vous est présentée et vous l'acceptez en cochant une case. Tant que vous ne l'avez pas acceptée, vous ne pouvez pas utiliser votre espace client. Si vous ne l'acceptez pas, vous pouvez clôturer votre compte."
      }
    ]
  },
  {
    "h": "13. Droit applicable, for et nullité partielle",
    "blocks": [
      {
        "p": "Le droit suisse s'applique. Le for est à Martigny, sous réserve des fors que la loi impose. Si une disposition de ces conditions est nulle ou ne peut pas être appliquée, les autres dispositions restent valables. La disposition concernée est remplacée par une règle valable qui se rapproche le plus possible de son but."
      }
    ]
  }
];
