# Système solaire

Un thème sombre en pixel art pour Claude Code. Le Soleil dépasse du bord gauche, les huit planètes sont alignées à droite, et le centre reste vide pour lire la conversation.

![Aperçu du décor (image fixe avec un texte d'exemple)](apercu.png)

## Ce qu'il contient

- un Soleil qui pulse, avec des rayons mobiles et des éruptions ;
- des planètes qui tournent et dérivent doucement ;
- une mascotte orange en combinaison spatiale ;
- des étoiles, des comètes et de petites étincelles.

Le décor s'affiche dans les applications desktop et mobile, pas dans le terminal. Il est prévu pour le mode sombre. Les animations sont coupées si le système demande d'en réduire.

## Installation

Dans un terminal, à l'invite de Claude Code :

```
/plugin install systeme-solaire --marketplace s4htztg29r-ctrl/systeme-solaire
```

Réponds `y` pour ajouter la source, puis choisis la portée.

Depuis un shell :

```
claude plugin install systeme-solaire --marketplace s4htztg29r-ctrl/systeme-solaire
```

Dans l'application desktop : clique sur **+** près de la zone de saisie, puis **Plugins**, **Add marketplace** avec `s4htztg29r-ctrl/systeme-solaire`, puis **Add plugin**.

## Utilisation

Une fois le mod installé et activé, le thème s'applique au démarrage d'une session. Désactive le mod pour l'arrêter. Il ne demande aucun réglage.

## Fonctionnement

- `hooks/scene.ts` dessine le décor.
- `hooks/register.tsx` définit les couleurs et applique le thème.
- `hooks/make-colors.js` et `hooks/make-colors.d.ts` sont des utilitaires fournis avec l'outil de création de mods de Claude Code, pour calculer la palette.

## Crédits et licence

Création de fan par Hamouuu, réalisée avec l'aide de Claude Code. Ce projet n'est pas officiel et n'est ni affilié à Anthropic ni approuvé par Anthropic. La mascotte est un clin d'œil au bot de Claude Code. « Claude » et « Anthropic » appartiennent à leurs titulaires.

Licence MIT (voir `LICENSE`). Elle ne s'applique pas aux fichiers `make-colors`, qui viennent de Claude Code. Elle ne donne aucun droit sur les marques ou l'identité visuelle d'Anthropic.
