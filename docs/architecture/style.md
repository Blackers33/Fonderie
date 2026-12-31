# Style architectural de l'API

## Règles

L'API suit une architecture en couches, découpée en modules par fonctionnalité (`auth/`, puis `backup/`, `catalog/`…). Chaque module contient ses trois couches.

| Couche | Composants | Rôle |
|---|---|---|
| Transverse | `ValidationPipe`, guards (prévus) | S'exécute avant les controllers, sur les routes concernées |
| Présentation | Controllers, DTO | Reçoit la requête HTTP, délègue, renvoie la réponse |
| Métier | Services | Applique les règles du domaine |
| Accès aux données | Client Drizzle (`DB_CLIENT`) | Lit et écrit dans Turso |

1. **Les dépendances descendent, d'une couche à la fois.** Un controller appelle un service, un service appelle Drizzle. Un controller n'importe jamais `DB_CLIENT` ni le schéma ; une couche basse n'appelle jamais une couche haute.
2. **Un controller reste mince.** Il reçoit un DTO, appelle une méthode de service et choisit le code HTTP. Aucune logique métier.
3. **Les entrées sont validées avant le controller.** Chaque DTO porte ses contraintes (`class-validator`) ; le `ValidationPipe` global rejette tout champ invalide ou inconnu (`whitelist`, `forbidNonWhitelisted`). Un service reçoit toujours des données valides.
4. **Un service reçoit sa base par injection.** Il demande `DB_CLIENT` à Nest et ne crée jamais lui-même de client. Les tests le remplacent par une fausse base.
5. **Pas de repository.** Les services écrivent leurs requêtes Drizzle directement : Drizzle isole déjà le code du dialecte SQL.
6. **Un User ne touche que ses données** (à venir, avec le `JwtAuthGuard`). Le `userId` des requêtes vient du JWT, jamais du corps de la requête. Seule exception : l'inscription, où l'app envoie l'UUID généré sur l'appareil, que l'Account reprend ([identité](../agents/identity.md)).

Écart assumé : les services lèvent des exceptions HTTP de Nest (`ConflictException`, `UnauthorizedException`). La couche métier connaît donc HTTP. C'est la convention de Nest : l'éviter demanderait des exceptions propres au domaine, traduites par un filtre, pour une API qui n'a qu'un seul client.

## Pourquoi ce style

La distillation ([Event Storming](event-storming.md#distillation--types-de-sous-domaine)) le décide : le contexte cœur, la Séance, vit sur l'appareil. L'API n'héberge que des contextes de support (Catalogue, Sauvegarde, Communauté) et un contexte générique (Identité). Leurs règles sont simples : dédoublonner un email, filtrer par `userId`, faire gagner le dernier écrit. Il n'y a pas de modèle riche à protéger, donc pas de raison de l'isoler derrière des abstractions.

L'architecture en couches est aussi celle que Nest propose par défaut (modules, controllers, services) : la suivre évite de lutter contre le framework.

## Alternatives écartées

| Style | Principe | Pourquoi pas ici |
|---|---|---|
| Hexagonale (ports et adapters) | Le domaine au centre ; il définit des interfaces (ports) que HTTP et la base implémentent (adapters) | Elle paie quand un domaine riche doit rester indépendant de plusieurs adapters. L'API n'a qu'un adapter d'entrée (HTTP), un de sortie (Turso), et peu de règles. |
| Clean Architecture | Même idée, avec une couche de cas d'usage entre controllers et entités | Mêmes raisons, avec une couche de plus qui ne ferait que relayer les appels des services. |
| Microservices | Un service déployable par contexte | Un seul développeur, une seule base, quatre contextes légers : le coût du déploiement et des appels réseau dépasserait le gain. |

## Compromis

| On gagne | On sacrifie |
|---|---|
| Peu de code : un module = un controller, un service, des DTO | Les services dépendent directement de Drizzle : changer d'ORM toucherait chaque service |
| Le style par défaut de Nest, connu de tout développeur Nest | Les tests imitent la chaîne Drizzle (`mockReturnThis()`) : réordonner une requête casse son mock |
| Un service se teste sans base, grâce à l'injection de `DB_CLIENT` | La couche métier connaît HTTP (voir l'écart assumé) |

## Quand le revoir

- **Un contexte cœur passe sur le serveur**, par exemple une suggestion de charge calculée par l'API : son modèle mériterait d'être isolé, et l'architecture hexagonale redeviendrait pertinente pour ce module.
- **Un deuxième adapter d'entrée apparaît** (job planifié, file de messages) : les exceptions HTTP dans les services deviennent un problème, et il faut des exceptions du domaine.

Le changement se ferait module par module : un module plus riche peut adopter un autre style sans toucher les autres.