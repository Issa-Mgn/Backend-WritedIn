export const buildFallbackPost = (idea, preferences = {}) => {
  const cleanIdea = idea.trim();
  let text = '';

  if (preferences.hooks !== false) {
    text += `J'ai longtemps sous-estimé ceci : ${cleanIdea}.\n\n`;
  }

  text += `Au fond, le vrai sujet n'est pas seulement "${cleanIdea}". C'est la façon dont on transforme une idée brute en message clair, utile et mémorable.\n\n`;
  text += 'Voici l’angle que je garderais :\n';
  text += '- Commencer par une observation concrète.\n';
  text += '- Montrer ce qui a changé dans votre façon de penser.\n';
  text += '- Terminer avec une question qui ouvre la discussion.\n\n';

  if (preferences.conversational !== false) {
    text += "Pas besoin d'en faire trop. Une bonne idée devient forte quand elle sonne vraie.\n\n";
  } else {
    text += 'Cette structure permet de clarifier le message et de renforcer sa portée professionnelle.\n\n';
  }

  if (preferences.hashtags !== false) {
    text += '#CreationDeContenu #LinkedIn #WritedIn';
  }

  return text;
};
