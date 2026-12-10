# Event Storming et DDD

Atelier exploratoire (Big Picture) mené le 09/12/2026 sur le domaine de Fonderie, suivi de la distillation, de la context map et d'un Design Level sur le contexte cœur. Il fait émerger les événements du domaine, les bounded contexts, leurs relations et le modèle tactique de la Séance. Le vocabulaire suit le [glossaire](../../GLOSSARY.md).

## Méthode

1. **Événements en vrac** : les faits du domaine, au passé, avec les termes du glossaire.
2. **Frise chronologique** : les flux indépendants sur des lignes parallèles.
3. **Événements charnières et frontières** : les bounded contexts candidats.
4. **Déclencheurs** : un acteur, une policy, le temps ou un système externe.
5. **Distillation** : le type de chaque contexte (cœur, support, générique).
6. **Context map** : les relations entre contextes.
7. **Design Level** : commandes, read models, aggregate et règles du contexte cœur.

Les lectures (consulter le Catalog, ses performances, ses statistiques) ne sont pas des événements : elles ne changent rien au domaine. Elles reviendront au Design Level sous forme de read models.

## Frise chronologique

```text
Entrée          User créé (en Guest) | Account créé

Préparation     Catalog Sync effectué → Custom Exercise créé → Routine créée → Target Sets définis
                → Program créé → Routine ajoutée à un Program

Séance          Workout commencé | Workout libre démarré
                → [ Set ajusté → Set completed → Rest démarré → Rest écoulé | Rest passé ] × n
                  · Set décoché (à tout moment, sur un Set completed)
                → Workout fini | Workout abandonné

Après           Backup effectué | Backup échoué · Workout supprimé

À tout moment   Routine modifiée · Routine supprimée · Custom Exercise modifié · Custom Exercise supprimé

Communauté      Routine publiée · Routine importée

Account         Account créé (promotion du Guest) → User connecté à un Account → Merge effectué
                → Restore effectué → User déconnecté → Account supprimé
```

`× n` : la boucle Set completed / Rest se répète pour chaque Set.

## Board par contexte

Légende : jaune = acteur, orange = événement, lilas = policy. Un acteur déclenche aussi la suite de sa ligne, sauf les événements issus d'une policy : le tableau « Déclencheurs » donne le détail. Le `flowchart` Mermaid s'importe dans Excalidraw.

```mermaid
flowchart TB
  subgraph identite["Identité"]
    direction LR
    guestCreated["User créé (en Guest)"] --> accountCreated["Account créé"] --> loggedIn["User connecté à un Account"] --> loggedOut["User déconnecté"] --> accountDeleted["Account supprimé"]
    merged["Merge effectué"]
    aIdAny["Guest ou User"] --> guestCreated
    aIdAny --> accountCreated
    aIdGuest["Guest"] --> loggedIn
    aIdUser["User"] --> loggedOut
    aIdUser --> accountDeleted
  end

  subgraph catalogue["Catalogue"]
    direction LR
    catalogSynced["Catalog Sync effectué"]
    customCreated["Custom Exercise créé"] --> customModified["Custom Exercise modifié"] --> customDeleted["Custom Exercise supprimé"]
    aCatalog["Guest ou User"] --> customCreated
  end

  subgraph planification["Planification"]
    direction LR
    routineCreated["Routine créée"] --> targetSetsDefined["Target Sets définis"] --> programCreated["Program créé"] --> routineAddedToProgram["Routine ajoutée à un Program"] --> routineModified["Routine modifiée"] --> routineDeleted["Routine supprimée"]
    aPlanning["Guest ou User"] --> routineCreated
  end

  subgraph seance["Séance"]
    direction LR
    workoutStarted["Workout commencé"] --> setCompleted["Set completed"]
    freeWorkoutStarted["Workout libre démarré"] --> setCompleted
    setAdjusted["Set ajusté"] --> setCompleted
    setCompleted --> setUnchecked["Set décoché"]
    setCompleted --> pRest["Policy : quand un Set est completed,<br>si son Rest est non nul, démarrer le Rest"] --> restStarted["Rest démarré"]
    restStarted --> restElapsed["Rest écoulé"]
    restStarted --> restSkipped["Rest passé"]
    setCompleted --> workoutFinished["Workout fini"] --> workoutDeleted["Workout supprimé"]
    workoutStarted --> workoutAbandoned["Workout abandonné"]
    aSeance["Guest ou User"] --> workoutStarted
    aSeance --> freeWorkoutStarted
    aTime["Temps"] --> restElapsed
  end

  subgraph sauvegarde["Sauvegarde"]
    direction LR
    backupDone["Backup effectué"]
    backupFailed["Backup échoué"]
    restoreDone["Restore effectué"]
  end

  subgraph communaute["Communauté"]
    direction LR
    routinePublished["Routine publiée"]
    routineImported["Routine importée"]
    aCommunity["User"] --> routinePublished
    aCommunity --> routineImported
  end

  pBackup["Policy : en fin de séance, à chaque modification de Routine<br>et à l'ouverture de l'app, si le User a un Account : Backup"]
  pCatalog["Policy : à l'entrée dans l'écran d'une Routine,<br>si la copie locale est trop ancienne : Catalog Sync"]
  pMerge["Policy : quand un Guest se connecte<br>à un Account existant : Merge"]
  pRestore["Policy : quand un User se connecte<br>à un Account : Restore"]

  workoutFinished --> pBackup
  routineModified --> pBackup
  pBackup --> backupDone
  pBackup --> backupFailed
  pCatalog --> catalogSynced
  loggedIn --> pMerge --> merged
  loggedIn --> pRestore --> restoreDone


  classDef event fill:#ffa94d,stroke:#e8590c,color:#000
  classDef policy fill:#d0bfff,stroke:#7048e8,color:#000
  classDef actor fill:#ffec99,stroke:#f08c00,color:#000
  class guestCreated,accountCreated,loggedIn,loggedOut,accountDeleted,merged,catalogSynced,customCreated,customModified,customDeleted,routineCreated,targetSetsDefined,programCreated,routineAddedToProgram,routineModified,routineDeleted,workoutStarted,freeWorkoutStarted,setAdjusted,setCompleted,setUnchecked,restStarted,restElapsed,restSkipped,workoutFinished,workoutAbandoned,workoutDeleted,backupDone,backupFailed,restoreDone,routinePublished,routineImported event
  class pRest,pBackup,pCatalog,pMerge,pRestore policy
  class aIdAny,aIdGuest,aIdUser,aCatalog,aPlanning,aSeance,aTime,aCommunity actor
```

## Événements charnières

| Charnière | Ce qui change après elle |
|---|---|
| `Workout commencé` | On passe de l'intention (Routine, Target Set) à la réalisation (Workout, Set). Les Target Sets sont copiés : le Workout ne dépend plus de la Routine. |
| `Workout fini` | Le Workout entre dans l'History. Il ne bouge plus et alimente la Previous Performance et le Backup. |
| `Account créé` | Le User peut sauvegarder et restaurer ses données. |
| `Routine publiée` | La Routine quitte l'espace privé du User : une copie publique, sans aucune performance. |

## Bounded contexts

| Contexte | Données possédées | Événements |
|---|---|---|
| **Identité** | `users` sur le serveur (email, hash du mot de passe) ; l'identité locale (`userId`, token) dans SecureStore | User créé (en Guest), Account créé, User connecté à un Account, User déconnecté, Account supprimé, Merge effectué |
| **Catalogue** | `exercises` (Catalog et Custom Exercises), `exercise_translations` | Catalog Sync effectué, Custom Exercise créé, modifié, supprimé |
| **Planification** | `routines` (Target Sets compris, dans `exercisesData`), `programs` | Routine créée, Target Sets définis, Routine modifiée, Routine supprimée, Program créé, Routine ajoutée à un Program |
| **Séance** | `workouts`, `performed_sets` (les Sets) | Workout commencé, Workout libre démarré, Set ajusté, Set completed, Set décoché, Rest démarré, Rest écoulé, Rest passé, Workout fini, Workout abandonné, Workout supprimé |
| **Sauvegarde** | Les colonnes `lastUploadedAt` sur le mobile ; sur le serveur, les copies des données du User | Backup effectué, Backup échoué, Restore effectué |
| **Communauté** | Les Published Routines (table à créer) | Routine publiée, Routine importée |

Choix retenus :

- **Planification et Séance sont deux contextes.** La copie des Target Sets à `Workout commencé` et le passage de « Target Set » à « Set » marquent la frontière : modifier une Routine ne touche jamais un Workout.
- **Les Custom Exercises appartiennent au Catalogue.** Ils sont créés depuis l'écran d'une Routine, mais ce sont des Exercises : même concept, même table.
- **La Progression n'est pas un contexte.** Elle ne produit aucun événement : l'History et la Previous Performance sont des lectures des Sets de la Séance.
- **La Sauvegarde ne réagit que par des policies.** Elle se place à côté des autres contextes, jamais à l'intérieur.

## Déclencheurs

| Déclencheur | Événements |
|---|---|
| Guest ou User | User créé (en Guest), Account créé, événements de Planification, du Catalogue (Custom Exercises) et de Séance, sauf `Rest démarré` et `Rest écoulé` |
| Guest | User connecté à un Account |
| User | User déconnecté, Account supprimé, Routine publiée, Routine importée |
| Policy | Rest démarré, Backup effectué ou échoué, Catalog Sync effectué, Merge effectué, Restore effectué |
| Temps | Rest écoulé |
| Système externe | Aucun |

Seules les policies franchissent les frontières entre contextes : elles alimenteront la context map.

## Distillation : types de sous-domaine

Fonderie est centrée sur la surcharge progressive : le contexte qui la sert directement est le cœur. Le type d'un contexte décide de l'effort à y investir.

| Type | Définition | Ce qu'on en fait |
|---|---|---|
| Cœur | Ce qui distingue le produit | Le meilleur modèle, le plus de tests |
| Support | Nécessaire et propre au métier, mais pas différenciant | Du code simple, sans modélisation riche |
| Générique | Résolu partout de la même façon | Une librairie ou un service existant |

| Contexte | Type | Pourquoi |
|---|---|---|
| **Séance** | Cœur | La surcharge progressive s'y joue : Sets completed, Previous Performance à battre. |
| **Planification** | Support | Indispensable (les Target Sets fixent l'intention), mais commune à toutes les apps de musculation. |
| **Catalogue** | Support | Contenu issu d'une source existante ; seuls le Catalog Sync et les Custom Exercises sont propres à Fonderie. |
| **Sauvegarde** | Support | Imposée par le local-first, avec des règles propres : le dernier écrit gagne, les suppressions survivent au Restore. |
| **Communauté** | Support | Fonction prévue (`could`), qui ne fait pas la valeur du produit. |
| **Identité** | Générique | Email, mot de passe, argon2, JWT ; seuls le Guest et le Merge lui sont propres. |

Conséquence : l'API n'héberge que des contextes de support et le contexte générique, le cœur vit sur l'appareil. D'où l'architecture en couches classique de l'API ([C4, niveau 3](c4.md#niveau-3--composants-de-lapi)) : un modèle riche, s'il en faut un, a sa place côté mobile.

## Context map

Pour chaque relation, l'amont fournit un modèle ou des données et l'aval en dépend. L'aval traite le modèle de l'amont selon l'un de ces patterns :

- **Conformist** : l'aval reprend le modèle de l'amont tel quel.
- **Anticorruption Layer (ACL)** : l'aval traduit le modèle de l'amont dans son propre langage.
- **Open Host Service + Published Language (OHS/PL)** : l'amont expose un protocole public stable, dans un format documenté.
- **Shared Kernel** : plusieurs contextes partagent volontairement une partie du modèle ; toute modification de ce noyau se fait en sachant qui en dépend.

Les patterns d'équipe (Customer/Supplier, Partnership) sont omis : le projet est mené par une seule personne.

Légende : jaune = cœur, bleu = support, gris = générique, vert = Shared Kernel. Chaque flèche va de l'amont vers l'aval.

```mermaid
flowchart LR
  identite["Identité<br>[Générique]"]
  catalogue["Catalogue<br>[Support]<br>OHS/PL : Catalog Sync"]
  planification["Planification<br>[Support]"]
  seance["Séance<br>[Cœur]"]
  sauvegarde["Sauvegarde<br>[Support]<br>OHS/PL : Backup, Restore"]
  communaute["Communauté<br>[Support]"]

  catalogue -->|"id d'Exercise<br>Conformist"| planification
  catalogue -->|"id d'Exercise<br>Conformist"| seance
  planification -->|"Target Sets copiés<br>ACL : toPerformedSets"| seance

  identite -->|"userId<br>Conformist"| catalogue
  identite -->|"userId<br>Conformist"| planification
  identite -->|"userId<br>Conformist"| seance
  identite -->|"userId<br>Conformist"| sauvegarde
  identite -->|"userId<br>Conformist"| communaute

  planification -->|"lignes à envoyer<br>Conformist"| sauvegarde
  seance -->|"lignes à envoyer<br>Conformist"| sauvegarde
  catalogue -->|"Custom Exercises à envoyer<br>Conformist"| sauvegarde

  planification -->|"Routine publiée<br>ACL"| communaute
  communaute -->|"Routine importée<br>ACL"| planification

  kernel["Shared Kernel<br>schéma SQLite"]
  identite ---|"Merge"| kernel
  sauvegarde ---|"Restore"| kernel
  kernel --- planification
  kernel --- seance
  kernel --- catalogue

  classDef core fill:#ffd43b,stroke:#f08c00,color:#000
  classDef supporting fill:#a5d8ff,stroke:#1c7ed6,color:#000
  classDef generic fill:#dee2e6,stroke:#868e96,color:#000
  classDef shared fill:#b2f2bb,stroke:#2f9e44,color:#000
  class seance core
  class catalogue,planification,sauvegarde,communaute supporting
  class identite generic
  class kernel shared
```

| Amont → aval | Ce qui passe | Pattern |
|---|---|---|
| Catalogue → Planification, Séance | L'id d'un Exercise (`bench_press`) | Conformist |
| Planification → Séance | Les Target Sets, copiés à `Workout commencé` | ACL : `toPerformedSets` (`apps/mobile/lib/performed-sets.ts`) les traduit en Sets |
| Identité → tous | Le `userId` | Conformist |
| Planification, Séance, Catalogue → Sauvegarde | Les lignes à envoyer au Backup | Conformist : schémas identiques sur le mobile et le serveur |
| API Sauvegarde → app | Backup et Restore | OHS/PL : routes JSON, DTO validés |
| Catalogue serveur → Catalogue mobile | Catalog Sync | OHS/PL : route publique en JSON |
| Planification ↔ Communauté | Routine publiée, Routine importée | ACL dans les deux sens : la publication retire ce qui est propre à l'auteur, l'import crée une copie indépendante |
| Identité, Sauvegarde ↔ Planification, Séance, Catalogue | Le schéma SQLite : le Merge réécrit le `userId`, le Restore insère des lignes | Shared Kernel : une table qui gagne un `userId` met à jour le Merge et le Restore |

## Design Level : Séance

Zoom sur le contexte cœur. Chaque événement se lit avec la même phrase : un acteur, qui voit un read model, envoie une commande à un aggregate ; l'aggregate vérifie ses règles ; si elles sont respectées, l'événement se produit.

Légende : vert = read model, bleu = commande, jaune pâle = aggregate (en pointillés : service de domaine), orange = événement, lilas = policy, jaune = temps. Toutes les commandes sont envoyées par le Guest ou le User, sauf « Démarrer le Rest », envoyée par la policy. Le Rest n'appartient pas à l'aggregate : il vit dans le minuteur (module natif `rest-timer`).

```mermaid
flowchart LR
  rm1["Ses Routines,<br>bandeau « Séance en cours »"] --> c1["Démarrer un Workout"] --> s1["Service : Démarrer un Workout<br>R1, R5"] --> e1["Workout commencé"]
  rm2["Bandeau « Séance en cours »"] --> c2["Démarrer un Workout libre"] --> s2["Service : Démarrer un Workout<br>R5"] --> e2["Workout libre démarré"]
  rm3["Écran du Workout,<br>Previous Performance"] --> c3["Ajuster un Set"] --> a3["Workout<br>R4"] --> e3["Set ajusté"]
  rm4["Écran du Workout"] --> c4["Cocher un Set"] --> a4["Workout<br>R4"] --> e4["Set completed"] --> p4["Policy : si son Rest est non nul,<br>démarrer le Rest"] --> c4b["Démarrer le Rest"] --> e4b["Rest démarré"]
  rm5["Écran du Workout"] --> c5["Décocher un Set"] --> a5["Workout<br>R4"] --> e5["Set décoché"]
  rm6["Décompte du Rest"] --> c6["Passer le Rest"] --> e6["Rest passé"]
  t6["Temps"] --> e6b["Rest écoulé"]
  rm7["Nombre de Sets non cochés"] --> c7["Finir le Workout"] --> a7["Workout<br>R2"]
  a7 -->|"au moins un Set completed"| e7["Workout fini"]
  a7 -->|"aucun Set completed"| e7b["Workout abandonné"]
  rm8["Écran du Workout"] --> c8["Abandonner le Workout"] --> a8["Workout<br>R3"] --> e8["Workout abandonné"]
  rm9["History"] --> c9["Supprimer un Workout"] --> a9["Workout"] --> e9["Workout supprimé"]

  classDef readModel fill:#b2f2bb,stroke:#2f9e44,color:#000
  classDef command fill:#a5d8ff,stroke:#1c7ed6,color:#000
  classDef aggregate fill:#fff3bf,stroke:#f08c00,color:#000
  classDef domainService fill:#fff3bf,stroke:#f08c00,color:#000,stroke-dasharray:5 5
  classDef event fill:#ffa94d,stroke:#e8590c,color:#000
  classDef policy fill:#d0bfff,stroke:#7048e8,color:#000
  classDef clock fill:#ffec99,stroke:#f08c00,color:#000
  class rm1,rm2,rm3,rm4,rm5,rm6,rm7,rm8,rm9 readModel
  class c1,c2,c3,c4,c4b,c5,c6,c7,c8,c9 command
  class a3,a4,a5,a7,a8,a9 aggregate
  class s1,s2 domainService
  class e1,e2,e3,e4,e4b,e5,e6,e6b,e7,e7b,e8,e9 event
  class p4 policy
  class t6 clock
```

### Commandes et read models

| Commande | Envoyée par | Read model | Événement |
|---|---|---|---|
| Démarrer un Workout | Guest ou User | Ses Routines, bandeau « Séance en cours » | Workout commencé |
| Démarrer un Workout libre | Guest ou User | Bandeau « Séance en cours » | Workout libre démarré |
| Ajuster un Set | Guest ou User | Écran du Workout, Previous Performance | Set ajusté |
| Cocher un Set | Guest ou User | Écran du Workout | Set completed |
| Décocher un Set | Guest ou User | Écran du Workout | Set décoché |
| Démarrer le Rest | Policy, après `Set completed` | Aucun | Rest démarré |
| Passer le Rest | Guest ou User | Décompte du Rest | Rest passé |
| Aucune | Le temps | Aucun | Rest écoulé |
| Finir le Workout | Guest ou User | Nombre de Sets non cochés | Workout fini, ou Workout abandonné (R2) |
| Abandonner le Workout | Guest ou User | Écran du Workout | Workout abandonné |
| Supprimer un Workout | Guest ou User | History | Workout supprimé |

« Reprendre » n'est pas une commande : rouvrir l'Active Workout ne change rien au domaine (voir les points chauds résolus).

### Aggregate et règles

L'aggregate est le **Workout** : le Workout en est la racine, ses Sets sont à l'intérieur. Toute commande sur un Set passe par le Workout, qui sait si elle est permise.

| # | Règle | Source |
|---|---|---|
| R1 | Démarré depuis une Routine, un Workout reçoit une copie indépendante des Target Sets | Glossaire |
| R2 | Finir sans aucun Set completed produit un Abandon | Glossaire, #47 |
| R3 | Abandonner est refusé dès qu'un Set est completed | #47 |
| R4 | Un Workout fini ne change plus : on peut seulement le supprimer | Design Level |
| R5 | Au plus un Active Workout par User : démarrer est refusé tant qu'il en existe un | Glossaire, #46 |

R5 porte sur plusieurs Workouts, alors qu'un aggregate ne voit que lui-même. Elle est donc garantie par le service de domaine « Démarrer un Workout », dans la même transaction que la création.

### Bilan DDD

| Catégorie | Définition |
|---|---|
| Entité | Une identité qui reste la même quand ses valeurs changent |
| Value object | Défini par ses seules valeurs : sans identité, immuable, il porte sa propre validation |
| Aggregate | Des entités qui changent d'un bloc, autour d'une racine qui garantit les règles |
| Service de domaine | Une opération du domaine qui n'appartient naturellement à aucune entité |
| Événement de domaine | Un fait passé |

Séance :

| Élément | Catégorie | Dans le code |
|---|---|---|
| Workout | Entité, racine de l'aggregate | Table `workouts` |
| Set | Entité, dans l'aggregate | Table `performed_sets` |
| Charge (≥ 0 kg, décimale), Reps (entier ≥ 0), durée de Rest (0 = pas de Rest) | Value objects | Pas encore de type dédié (saisie : #43) |
| Position d'un Set (Exercise + numéro de Set) | Value object | `exerciseId`, `exerciseOrder`, `setOrder` |
| Démarrer un Workout (R1, R5) | Service de domaine | `startWorkout`, `toPerformedSets` |
| Previous Performance | Service de domaine, en lecture | À venir (#48) |
| Les 11 événements de la Séance | Événements de domaine | Pas de type dédié : ce sont les écritures en base |

Autres contextes, sans Design Level :

| Contexte | Aggregate (racine) | Value objects |
|---|---|---|
| Planification | Routine | Target Set (type `TargetSet`, `packages/shared-utils`) |
| Catalogue | Exercise | Exercise Type, id en slug (`bench_press`) |
| Identité | Account | Email |
| Communauté | Published Routine | La copie figée de ses Target Sets |

### Écarts entre le code et les règles

- **R2** : `finishWorkout` ne vérifie pas qu'il y a au moins un Set completed ; seul l'écran le contrôle (#47).
- **R4** : `updateSetCompleted` modifie le Set sans passer par le Workout, et ne vérifie pas qu'il n'est pas fini.
- **R5** : `startWorkout` reprend l'Active Workout au lieu de refuser (#46).

## Points chauds ouverts

Aucun.

## Points chauds résolus

- **« terminé »** : « terminer » reste proscrit pour Finish, car toucher « Terminer » peut aboutir à un Finish ou à un Abandon. La doc emploie « fini » (`Workout fini`), le verbe que le glossaire utilise déjà dans la définition d'Abandon.
- **Reprise d'une séance interrompue** (#46) : ce n'est pas un événement. L'Active Workout reste dans la base quand l'app se ferme ; le bandeau « Séance en cours » est un read model. La règle « au plus un Active Workout par User » est garantie par le domaine : démarrer un Workout est refusé tant qu'un Active Workout existe, et l'app propose de le reprendre ou d'y mettre fin (Finish ou Abandon).
- **Vocabulaire de la communauté** : le glossaire définit Community, Published Routine, Publish et Import. Une Published Routine est anonyme et figée au moment de la publication.
- **Merge et Restore** : ils écrivent directement dans les tables de Planification, Séance et Catalogue, en une seule transaction. Le schéma SQLite est un Shared Kernel : le Merge ne change que le propriétaire des lignes, le Restore réinsère des données déjà validées par leurs contextes. Condition : une table qui gagne un `userId` met à jour le Merge et le Restore, avec un test unitaire du Merge comme garde-fou. L'ADR prévu par #6 reprendra cette décision.
- **Published Routines d'un Account supprimé** (#28) : elles restent dans la Community. La suppression de l'Account efface le lien avec leur auteur, ce qui les rend réellement anonymes. Avant de publier, le User est prévenu que sa Published Routine restera publique même s'il supprime son Account (#60).
