# Design patterns de l'API

Quatre patterns structurent l'API. Chacun est présenté par le problème qu'il résout dans Fonderie, avec son catalogue d'origine.

| Pattern | Catalogue | Où |
|---|---|---|
| Injection de dépendances | Martin Fowler, *Inversion of Control Containers and the Dependency Injection pattern* (2004) | Constructeurs des services |
| Factory | GoF, famille Création (forme simple : une fonction fabrique) | `db/db.module.ts`, `db/client.ts` |
| Singleton | GoF, famille Création (garanti par le conteneur de Nest) | Portée par défaut des providers |
| DTO (Data Transfer Object) | Martin Fowler, *Patterns of Enterprise Application Architecture* (2002) | `auth/dto/` |

## Injection de dépendances

**Problème** : un service qui crée lui-même son client de base ne peut pas être testé sans vraie base.

**Solution** : le service déclare ce dont il a besoin dans son constructeur ; le conteneur de Nest le lui fournit.

```ts
@Injectable()
export class AuthService {
  constructor(@Inject(DB_CLIENT) private readonly db: Database) {}
}
```

**Gain** : le test passe une fausse base au constructeur (`new AuthService(mockDb)`, dans `auth.service.spec.ts`), et tourne en CI sans Turso.

## Factory

**Problème** : construire le client Turso demande de lire l'environnement, de vérifier l'URL et de choisir les options. Répété à chaque usage, ce code divergerait.

**Solution** : une seule fonction fabrique, `createDb`, que Nest appelle pour fournir `DB_CLIENT`.

```ts
// db.module.ts
providers: [{ provide: DB_CLIENT, useFactory: createDb }]
```

**Gain** : un seul endroit sait construire le client ; une variable manquante (`TURSO_DATABASE_URL`) fait échouer le démarrage avec un message clair.

**Nuance** : ce n'est pas le Factory Method du GoF au sens strict (une méthode redéfinie par des sous-classes), mais sa forme simple, courante en TypeScript.

## Singleton

**Problème** : ouvrir un client Turso par requête gaspillerait des connexions.

**Solution** : les providers Nest ont par défaut une portée singleton. `createDb` n'est appelée qu'une fois, et la même instance est injectée partout.

**Nuance** : ce n'est pas le Singleton classique du GoF (un `getInstance()` statique), que l'on ne peut pas remplacer dans un test. Ici, l'unicité vient du conteneur : le code reste testable.

## DTO

**Problème** : le format des données reçues ne doit dépendre ni du schéma de la base, ni de la logique métier, et il doit être validé avant d'atteindre un service.

**Solution** : une classe par entrée de l'API, qui porte ses contraintes de validation.

```ts
export class RegisterDto {
  @IsUUID('4') id!: string
  @IsEmail() email!: string
  @IsString() @MinLength(PASSWORD_MIN_LENGTH) password!: string
}
```

Le `ValidationPipe` global rejette toute requête qui ne respecte pas le DTO, ou qui contient un champ en plus.

**Gain** : la table `users` peut évoluer sans changer le contrat de l'API ; un champ inattendu (par exemple `passwordHash`) est refusé avant d'atteindre le service.

**Nuance** : chez Fowler, le DTO sert d'abord à regrouper des données pour réduire les appels réseau. Ici, il sert surtout de contrat d'entrée validé.

## Ce qui n'est pas un pattern ici

Les décorateurs TypeScript (`@Controller`, `@Injectable`, `@IsEmail`) ne sont pas le pattern Decorator du GoF : ils attachent des métadonnées à une classe, alors que le pattern Decorator enveloppe un objet pour lui ajouter un comportement.