import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      // Navigation
      "nav.home": "Home",
      "nav.profile": "Profile",
      "nav.applications": "Applications",
      "nav.saved": "Saved",
      "nav.chatbot": "AI Assistant",
      "nav.signOut": "Sign Out",
      
      // Landing Page
      "landing.hero": "Spend a little life easier",
      "landing.subtitle": "powered by AI Career Management",
      "landing.typewriter1": "AI-powered Career Guidance",
      "landing.typewriter2": "Scholarships & Internships",
      "landing.typewriter3": "Mentorship and Growth",
      "landing.cta": "Get Started Today",
      "landing.feature1.title": "AI-Powered Insights",
      "landing.feature1.desc": "Get personalized career recommendations",
      "landing.feature2.title": "Goal Tracking",
      "landing.feature2.desc": "Monitor your career progress effortlessly",
      "landing.feature3.title": "Mentorship",
      "landing.feature3.desc": "Connect with industry professionals",
      
      // Auth
      "auth.signUp": "Sign Up",
      "auth.signIn": "Sign In",
      "auth.email": "Email Address",
      "auth.password": "Password",
      "auth.confirmPassword": "Confirm Password",
      "auth.createAccount": "Create Account",
      "auth.signInWithGoogle": "Sign up with Google",
      "auth.alreadyHaveAccount": "Already have an account?",
      "auth.joinKaxis": "Join Kaxis",
      "auth.startJourney": "Start your career journey today",
      
      // Registration
      "register.profilePicture": "Profile Picture",
      "register.uploadPhoto": "Upload your profile photo (optional)",
      "register.basicInfo": "Basic Information",
      "register.tellAbout": "Tell us about yourself",
      "register.fullName": "Full Name",
      "register.age": "Age",
      "register.about": "About You",
      "register.academicLevel": "Academic Level",
      "register.currentSchool": "Current School",
      "register.interests": "Career Interests",
      "register.selectInterests": "Select areas that interest you (choose 3-5)",
      "register.uploadCV": "Upload CV/Resume",
      "register.newsletter": "Subscribe to newsletter",
      "register.terms": "I agree to the Terms & Conditions",
      "register.continue": "Continue",
      "register.back": "Back",
      "register.complete": "Complete Setup",
      
      // Profile/Dashboard
      "profile.welcome": "Welcome back",
      "profile.dashboard": "Dashboard",
      "profile.scholarships": "Scholarships",
      "profile.internships": "Internships",
      "profile.advice": "Professional Advice",
      "profile.applications": "Applications",
      "profile.saved": "Saved Opportunities",
      "profile.journey": "Your Journey",
      "profile.goalAchieved": "Goal Achieved",
      "profile.interviews": "Interviews",
      
      // Chatbot
      "chatbot.title": "Career Advisor AI",
      "chatbot.subtitle": "Your intelligent guide to career success",
      "chatbot.placeholder": "Ask me about your career goals, skills, or industry insights...",
      "chatbot.ready": "Ready to help!",
      
      // Common
      "common.loading": "Loading...",
      "common.save": "Save",
      "common.cancel": "Cancel",
      "common.edit": "Edit",
      "common.delete": "Delete",
      "common.search": "Search",
      "common.filter": "Filter",
      "common.sort": "Sort",
      
      // Footer
      "footer.madeWith": "Made with",
      "footer.forSuccess": "for your career success",
      "footer.rights": "All rights reserved"
    }
  },
  fr: {
    translation: {
      // Navigation
      "nav.home": "Accueil",
      "nav.profile": "Profil",
      "nav.applications": "Candidatures",
      "nav.saved": "Sauvegardé",
      "nav.chatbot": "Assistant IA",
      "nav.signOut": "Se déconnecter",
      
      // Landing Page
      "landing.hero": "Rendez la vie un peu plus facile",
      "landing.subtitle": "alimenté par la gestion de carrière IA",
      "landing.typewriter1": "Orientation de carrière alimentée par l'IA",
      "landing.typewriter2": "Bourses et stages",
      "landing.typewriter3": "Mentorat et croissance",
      "landing.cta": "Commencer aujourd'hui",
      "landing.feature1.title": "Insights alimentés par l'IA",
      "landing.feature1.desc": "Obtenez des recommandations de carrière personnalisées",
      "landing.feature2.title": "Suivi des objectifs",
      "landing.feature2.desc": "Surveillez vos progrès de carrière sans effort",
      "landing.feature3.title": "Mentorat",
      "landing.feature3.desc": "Connectez-vous avec des professionnels de l'industrie",
      
      // Auth
      "auth.signUp": "S'inscrire",
      "auth.signIn": "Se connecter",
      "auth.email": "Adresse e-mail",
      "auth.password": "Mot de passe",
      "auth.confirmPassword": "Confirmer le mot de passe",
      "auth.createAccount": "Créer un compte",
      "auth.signInWithGoogle": "S'inscrire avec Google",
      "auth.alreadyHaveAccount": "Vous avez déjà un compte?",
      "auth.joinKaxis": "Rejoindre Kaxis",
      "auth.startJourney": "Commencez votre parcours professionnel aujourd'hui",
      
      // Registration
      "register.profilePicture": "Photo de profil",
      "register.uploadPhoto": "Téléchargez votre photo de profil (optionnel)",
      "register.basicInfo": "Informations de base",
      "register.tellAbout": "Parlez-nous de vous",
      "register.fullName": "Nom complet",
      "register.age": "Âge",
      "register.about": "À propos de vous",
      "register.academicLevel": "Niveau académique",
      "register.currentSchool": "École actuelle",
      "register.interests": "Intérêts de carrière",
      "register.selectInterests": "Sélectionnez les domaines qui vous intéressent (choisissez 3-5)",
      "register.uploadCV": "Télécharger CV/Résumé",
      "register.newsletter": "S'abonner à la newsletter",
      "register.terms": "J'accepte les termes et conditions",
      "register.continue": "Continuer",
      "register.back": "Retour",
      "register.complete": "Terminer la configuration",
      
      // Profile/Dashboard
      "profile.welcome": "Bon retour",
      "profile.dashboard": "Tableau de bord",
      "profile.scholarships": "Bourses",
      "profile.internships": "Stages",
      "profile.advice": "Conseils professionnels",
      "profile.applications": "Candidatures",
      "profile.saved": "Opportunités sauvegardées",
      "profile.journey": "Votre parcours",
      "profile.goalAchieved": "Objectif atteint",
      "profile.interviews": "Entretiens",
      
      // Chatbot
      "chatbot.title": "Conseiller de carrière IA",
      "chatbot.subtitle": "Votre guide intelligent vers le succès professionnel",
      "chatbot.placeholder": "Demandez-moi vos objectifs de carrière, compétences ou insights de l'industrie...",
      "chatbot.ready": "Prêt à aider!",
      
      // Common
      "common.loading": "Chargement...",
      "common.save": "Sauvegarder",
      "common.cancel": "Annuler",
      "common.edit": "Modifier",
      "common.delete": "Supprimer",
      "common.search": "Rechercher",
      "common.filter": "Filtrer",
      "common.sort": "Trier",
      
      // Footer
      "footer.madeWith": "Fait avec",
      "footer.forSuccess": "pour votre succès professionnel",
      "footer.rights": "Tous droits réservés"
    }
  },
  es: {
    translation: {
      // Navigation
      "nav.home": "Inicio",
      "nav.profile": "Perfil",
      "nav.applications": "Aplicaciones",
      "nav.saved": "Guardado",
      "nav.chatbot": "Asistente IA",
      "nav.signOut": "Cerrar sesión",
      
      // Landing Page
      "landing.hero": "Haz la vida un poco más fácil",
      "landing.subtitle": "impulsado por la gestión de carrera con IA",
      "landing.typewriter1": "Orientación profesional impulsada por IA",
      "landing.typewriter2": "Becas y prácticas",
      "landing.typewriter3": "Mentoría y crecimiento",
      "landing.cta": "Comenzar hoy",
      "landing.feature1.title": "Insights impulsados por IA",
      "landing.feature1.desc": "Obtén recomendaciones profesionales personalizadas",
      "landing.feature2.title": "Seguimiento de objetivos",
      "landing.feature2.desc": "Monitorea tu progreso profesional sin esfuerzo",
      "landing.feature3.title": "Mentoría",
      "landing.feature3.desc": "Conéctate con profesionales de la industria",
      
      // Auth
      "auth.signUp": "Registrarse",
      "auth.signIn": "Iniciar sesión",
      "auth.email": "Dirección de correo",
      "auth.password": "Contraseña",
      "auth.confirmPassword": "Confirmar contraseña",
      "auth.createAccount": "Crear cuenta",
      "auth.signInWithGoogle": "Registrarse con Google",
      "auth.alreadyHaveAccount": "¿Ya tienes una cuenta?",
      "auth.joinKaxis": "Únete a Kaxis",
      "auth.startJourney": "Comienza tu viaje profesional hoy",
      
      // Registration
      "register.profilePicture": "Foto de perfil",
      "register.uploadPhoto": "Sube tu foto de perfil (opcional)",
      "register.basicInfo": "Información básica",
      "register.tellAbout": "Cuéntanos sobre ti",
      "register.fullName": "Nombre completo",
      "register.age": "Edad",
      "register.about": "Sobre ti",
      "register.academicLevel": "Nivel académico",
      "register.currentSchool": "Escuela actual",
      "register.interests": "Intereses profesionales",
      "register.selectInterests": "Selecciona áreas que te interesen (elige 3-5)",
      "register.uploadCV": "Subir CV/Currículum",
      "register.newsletter": "Suscribirse al boletín",
      "register.terms": "Acepto los términos y condiciones",
      "register.continue": "Continuar",
      "register.back": "Atrás",
      "register.complete": "Completar configuración",
      
      // Profile/Dashboard
      "profile.welcome": "Bienvenido de vuelta",
      "profile.dashboard": "Panel de control",
      "profile.scholarships": "Becas",
      "profile.internships": "Prácticas",
      "profile.advice": "Consejo profesional",
      "profile.applications": "Aplicaciones",
      "profile.saved": "Oportunidades guardadas",
      "profile.journey": "Tu viaje",
      "profile.goalAchieved": "Objetivo logrado",
      "profile.interviews": "Entrevistas",
      
      // Chatbot
      "chatbot.title": "Consejero de carrera IA",
      "chatbot.subtitle": "Tu guía inteligente hacia el éxito profesional",
      "chatbot.placeholder": "Pregúntame sobre tus objetivos profesionales, habilidades o insights de la industria...",
      "chatbot.ready": "¡Listo para ayudar!",
      
      // Common
      "common.loading": "Cargando...",
      "common.save": "Guardar",
      "common.cancel": "Cancelar",
      "common.edit": "Editar",
      "common.delete": "Eliminar",
      "common.search": "Buscar",
      "common.filter": "Filtrar",
      "common.sort": "Ordenar",
      
      // Footer
      "footer.madeWith": "Hecho con",
      "footer.forSuccess": "para tu éxito profesional",
      "footer.rights": "Todos los derechos reservados"
    }
  },
  de: {
    translation: {
      // Navigation
      "nav.home": "Startseite",
      "nav.profile": "Profil",
      "nav.applications": "Bewerbungen",
      "nav.saved": "Gespeichert",
      "nav.chatbot": "KI-Assistent",
      "nav.signOut": "Abmelden",
      
      // Landing Page
      "landing.hero": "Machen Sie das Leben etwas einfacher",
      "landing.subtitle": "angetrieben von KI-Karrieremanagement",
      "landing.typewriter1": "KI-gestützte Karriereberatung",
      "landing.typewriter2": "Stipendien und Praktika",
      "landing.typewriter3": "Mentoring und Wachstum",
      "landing.cta": "Heute beginnen",
      "landing.feature1.title": "KI-gestützte Einblicke",
      "landing.feature1.desc": "Erhalten Sie personalisierte Karriereempfehlungen",
      "landing.feature2.title": "Zielverfolgung",
      "landing.feature2.desc": "Überwachen Sie Ihren Karrierefortschritt mühelos",
      "landing.feature3.title": "Mentoring",
      "landing.feature3.desc": "Verbinden Sie sich mit Branchenprofis",
      
      // Auth
      "auth.signUp": "Registrieren",
      "auth.signIn": "Anmelden",
      "auth.email": "E-Mail-Adresse",
      "auth.password": "Passwort",
      "auth.confirmPassword": "Passwort bestätigen",
      "auth.createAccount": "Konto erstellen",
      "auth.signInWithGoogle": "Mit Google registrieren",
      "auth.alreadyHaveAccount": "Haben Sie bereits ein Konto?",
      "auth.joinKaxis": "Kaxis beitreten",
      "auth.startJourney": "Beginnen Sie heute Ihre Karrierereise",
      
      // Registration
      "register.profilePicture": "Profilbild",
      "register.uploadPhoto": "Laden Sie Ihr Profilbild hoch (optional)",
      "register.basicInfo": "Grundinformationen",
      "register.tellAbout": "Erzählen Sie uns von sich",
      "register.fullName": "Vollständiger Name",
      "register.age": "Alter",
      "register.about": "Über Sie",
      "register.academicLevel": "Akademisches Niveau",
      "register.currentSchool": "Aktuelle Schule",
      "register.interests": "Karriereinteressen",
      "register.selectInterests": "Wählen Sie Bereiche aus, die Sie interessieren (wählen Sie 3-5)",
      "register.uploadCV": "Lebenslauf hochladen",
      "register.newsletter": "Newsletter abonnieren",
      "register.terms": "Ich stimme den Geschäftsbedingungen zu",
      "register.continue": "Weiter",
      "register.back": "Zurück",
      "register.complete": "Setup abschließen",
      
      // Profile/Dashboard
      "profile.welcome": "Willkommen zurück",
      "profile.dashboard": "Dashboard",
      "profile.scholarships": "Stipendien",
      "profile.internships": "Praktika",
      "profile.advice": "Professioneller Rat",
      "profile.applications": "Bewerbungen",
      "profile.saved": "Gespeicherte Möglichkeiten",
      "profile.journey": "Ihre Reise",
      "profile.goalAchieved": "Ziel erreicht",
      "profile.interviews": "Interviews",
      
      // Chatbot
      "chatbot.title": "Karriereberater KI",
      "chatbot.subtitle": "Ihr intelligenter Leitfaden zum beruflichen Erfolg",
      "chatbot.placeholder": "Fragen Sie mich nach Ihren Karrierezielen, Fähigkeiten oder Brancheneinblicken...",
      "chatbot.ready": "Bereit zu helfen!",
      
      // Common
      "common.loading": "Laden...",
      "common.save": "Speichern",
      "common.cancel": "Abbrechen",
      "common.edit": "Bearbeiten",
      "common.delete": "Löschen",
      "common.search": "Suchen",
      "common.filter": "Filtern",
      "common.sort": "Sortieren",
      
      // Footer
      "footer.madeWith": "Gemacht mit",
      "footer.forSuccess": "für Ihren beruflichen Erfolg",
      "footer.rights": "Alle Rechte vorbehalten"
    }
  },
  hi: {
    translation: {
      // Navigation
      "nav.home": "होम",
      "nav.profile": "प्रोफाइल",
      "nav.applications": "आवेदन",
      "nav.saved": "सेव किए गए",
      "nav.chatbot": "AI सहायक",
      "nav.signOut": "साइन आउट",
      
      // Landing Page
      "landing.hero": "जीवन को थोड़ा आसान बनाएं",
      "landing.subtitle": "AI करियर प्रबंधन द्वारा संचालित",
      "landing.typewriter1": "AI-संचालित करियर मार्गदर्शन",
      "landing.typewriter2": "छात्रवृत्ति और इंटर्नशिप",
      "landing.typewriter3": "मेंटरशिप और विकास",
      "landing.cta": "आज ही शुरू करें",
      "landing.feature1.title": "AI-संचालित अंतर्दृष्टि",
      "landing.feature1.desc": "व्यक्तिगत करियर सिफारिशें प्राप्त करें",
      "landing.feature2.title": "लक्ष्य ट्रैकिंग",
      "landing.feature2.desc": "अपनी करियर प्रगति को आसानी से मॉनिटर करें",
      "landing.feature3.title": "मेंटरशिप",
      "landing.feature3.desc": "उद्योग के पेशेवरों से जुड़ें",
      
      // Auth
      "auth.signUp": "साइन अप",
      "auth.signIn": "साइन इन",
      "auth.email": "ईमेल पता",
      "auth.password": "पासवर्ड",
      "auth.confirmPassword": "पासवर्ड की पुष्टि करें",
      "auth.createAccount": "खाता बनाएं",
      "auth.signInWithGoogle": "Google के साथ साइन अप करें",
      "auth.alreadyHaveAccount": "पहले से खाता है?",
      "auth.joinKaxis": "Kaxis में शामिल हों",
      "auth.startJourney": "आज ही अपनी करियर यात्रा शुरू करें",
      
      // Registration
      "register.profilePicture": "प्रोफाइल चित्र",
      "register.uploadPhoto": "अपनी प्रोफाइल फोटो अपलोड करें (वैकल्पिक)",
      "register.basicInfo": "बुनियादी जानकारी",
      "register.tellAbout": "हमें अपने बारे में बताएं",
      "register.fullName": "पूरा नाम",
      "register.age": "उम्र",
      "register.about": "आपके बारे में",
      "register.academicLevel": "शैक्षणिक स्तर",
      "register.currentSchool": "वर्तमान स्कूल",
      "register.interests": "करियर रुचियां",
      "register.selectInterests": "उन क्षेत्रों का चयन करें जो आपको रुचिकर लगते हैं (3-5 चुनें)",
      "register.uploadCV": "CV/रिज्यूमे अपलोड करें",
      "register.newsletter": "न्यूज़लेटर की सदस्यता लें",
      "register.terms": "मैं नियम और शर्तों से सहमत हूं",
      "register.continue": "जारी रखें",
      "register.back": "वापस",
      "register.complete": "सेटअप पूरा करें",
      
      // Profile/Dashboard
      "profile.welcome": "वापसी पर स्वागत",
      "profile.dashboard": "डैशबोर्ड",
      "profile.scholarships": "छात्रवृत्ति",
      "profile.internships": "इंटर्नशिप",
      "profile.advice": "व्यावसायिक सलाह",
      "profile.applications": "आवेदन",
      "profile.saved": "सेव किए गए अवसर",
      "profile.journey": "आपकी यात्रा",
      "profile.goalAchieved": "लक्ष्य हासिल",
      "profile.interviews": "इंटरव्यू",
      
      // Chatbot
      "chatbot.title": "करियर सलाहकार AI",
      "chatbot.subtitle": "करियर सफलता के लिए आपका बुद्धिमान गाइड",
      "chatbot.placeholder": "मुझसे अपने करियर लक्ष्यों, कौशल या उद्योग की जानकारी के बारे में पूछें...",
      "chatbot.ready": "मदद के लिए तैयार!",
      
      // Common
      "common.loading": "लोड हो रहा है...",
      "common.save": "सेव करें",
      "common.cancel": "रद्द करें",
      "common.edit": "संपादित करें",
      "common.delete": "हटाएं",
      "common.search": "खोजें",
      "common.filter": "फिल्टर",
      "common.sort": "क्रमबद्ध करें",
      
      // Footer
      "footer.madeWith": "के साथ बनाया गया",
      "footer.forSuccess": "आपकी करियर सफलता के लिए",
      "footer.rights": "सभी अधिकार सुरक्षित"
    }
  },
  od: {
    translation: {
      // Navigation
      "nav.home": "ଘର",
      "nav.profile": "ପ୍ରୋଫାଇଲ୍",
      "nav.applications": "ଆବେଦନ",
      "nav.saved": "ସେଭ୍ କରାଯାଇଛି",
      "nav.chatbot": "AI ସହାୟକ",
      "nav.signOut": "ସାଇନ୍ ଆଉଟ୍",
      
      // Landing Page
      "landing.hero": "ଜୀବନକୁ ଟିକିଏ ସହଜ କରନ୍ତୁ",
      "landing.subtitle": "AI କ୍ୟାରିୟର ପରିଚାଳନା ଦ୍ୱାରା ଚାଳିତ",
      "landing.typewriter1": "AI-ଚାଳିତ କ୍ୟାରିୟର ମାର୍ଗଦର୍ଶନ",
      "landing.typewriter2": "ଛାତ୍ରବୃତ୍ତି ଏବଂ ଇଣ୍ଟର୍ନସିପ୍",
      "landing.typewriter3": "ମେଣ୍ଟରସିପ୍ ଏବଂ ବିକାଶ",
      "landing.cta": "ଆଜି ଆରମ୍ଭ କରନ୍ତୁ",
      "landing.feature1.title": "AI-ଚାଳିତ ଅନ୍ତର୍ଦୃଷ୍ଟି",
      "landing.feature1.desc": "ବ୍ୟକ୍ତିଗତ କ୍ୟାରିୟର ସୁପାରିଶ ପାଆନ୍ତୁ",
      "landing.feature2.title": "ଲକ୍ଷ୍ୟ ଟ୍ରାକିଂ",
      "landing.feature2.desc": "ଆପଣଙ୍କ କ୍ୟାରିୟର ପ୍ରଗତିକୁ ସହଜରେ ମନିଟର କରନ୍ତୁ",
      "landing.feature3.title": "ମେଣ୍ଟରସିପ୍",
      "landing.feature3.desc": "ଇଣ୍ଡଷ୍ଟ୍ରି ପ୍ରଫେସନାଲମାନଙ୍କ ସହିତ ସଂଯୋଗ କରନ୍ତୁ",
      
      // Auth
      "auth.signUp": "ସାଇନ୍ ଅପ୍",
      "auth.signIn": "ସାଇନ୍ ଇନ୍",
      "auth.email": "ଇମେଲ୍ ଠିକଣା",
      "auth.password": "ପାସୱାର୍ଡ",
      "auth.confirmPassword": "ପାସୱାର୍ଡ ନିଶ୍ଚିତ କରନ୍ତୁ",
      "auth.createAccount": "ଖାତା ସୃଷ୍ଟି କରନ୍ତୁ",
      "auth.signInWithGoogle": "Google ସହିତ ସାଇନ୍ ଅପ୍ କରନ୍ତୁ",
      "auth.alreadyHaveAccount": "ପୂର୍ବରୁ ଖାତା ଅଛି?",
      "auth.joinKaxis": "Kaxis ରେ ଯୋଗ ଦିଅନ୍ତୁ",
      "auth.startJourney": "ଆଜି ଆପଣଙ୍କ କ୍ୟାରିୟର ଯାତ୍ରା ଆରମ୍ଭ କରନ୍ତୁ",
      
      // Registration
      "register.profilePicture": "ପ୍ରୋଫାଇଲ୍ ଚିତ୍ର",
      "register.uploadPhoto": "ଆପଣଙ୍କ ପ୍ରୋଫାଇଲ୍ ଫଟୋ ଅପଲୋଡ୍ କରନ୍ତୁ (ଇଚ୍ଛାଧୀନ)",
      "register.basicInfo": "ମୌଳିକ ସୂଚନା",
      "register.tellAbout": "ଆମକୁ ଆପଣଙ୍କ ବିଷୟରେ କୁହନ୍ତୁ",
      "register.fullName": "ପୂର୍ଣ୍ଣ ନାମ",
      "register.age": "ବୟସ",
      "register.about": "ଆପଣଙ୍କ ବିଷୟରେ",
      "register.academicLevel": "ଶିକ୍ଷାଗତ ସ୍ତର",
      "register.currentSchool": "ବର୍ତ୍ତମାନ ବିଦ୍ୟାଳୟ",
      "register.interests": "କ୍ୟାରିୟର ଆଗ୍ରହ",
      "register.selectInterests": "ଆପଣଙ୍କୁ ଆଗ୍ରହୀ କ୍ଷେତ୍ରଗୁଡିକ ବାଛନ୍ତୁ (3-5 ବାଛନ୍ତୁ)",
      "register.uploadCV": "CV/ରିଜ୍ୟୁମ୍ ଅପଲୋଡ୍ କରନ୍ତୁ",
      "register.newsletter": "ନ୍ୟୁଜଲେଟର ସବସ୍କ୍ରାଇବ କରନ୍ତୁ",
      "register.terms": "ମୁଁ ନିୟମ ଏବଂ ସର୍ତ୍ତାବଳୀ ସହିତ ସହମତ",
      "register.continue": "ଜାରି ରଖନ୍ତୁ",
      "register.back": "ପଛକୁ",
      "register.complete": "ସେଟଅପ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ",
      
      // Profile/Dashboard
      "profile.welcome": "ଫେରିବାରେ ସ୍ୱାଗତ",
      "profile.dashboard": "ଡ୍ୟାସବୋର୍ଡ",
      "profile.scholarships": "ଛାତ୍ରବୃତ୍ତି",
      "profile.internships": "ଇଣ୍ଟର୍ନସିପ୍",
      "profile.advice": "ବୃତ୍ତିଗତ ପରାମର୍ଶ",
      "profile.applications": "ଆବେଦନ",
      "profile.saved": "ସେଭ୍ କରାଯାଇଥିବା ସୁଯୋଗ",
      "profile.journey": "ଆପଣଙ୍କ ଯାତ୍ରା",
      "profile.goalAchieved": "ଲକ୍ଷ୍ୟ ହାସଲ",
      "profile.interviews": "ସାକ୍ଷାତକାର",
      
      // Chatbot
      "chatbot.title": "କ୍ୟାରିୟର ପରାମର୍ଶଦାତା AI",
      "chatbot.subtitle": "କ୍ୟାରିୟର ସଫଳତା ପାଇଁ ଆପଣଙ୍କର ବୁଦ୍ଧିମାନ ଗାଇଡ୍",
      "chatbot.placeholder": "ଆପଣଙ୍କ କ୍ୟାରିୟର ଲକ୍ଷ୍ୟ, କୌଶଳ କିମ୍ବା ଇଣ୍ଡଷ୍ଟ୍ରି ଅନ୍ତର୍ଦୃଷ୍ଟି ବିଷୟରେ ମୋତେ ପଚାରନ୍ତୁ...",
      "chatbot.ready": "ସାହାଯ୍ୟ କରିବାକୁ ପ୍ରସ୍ତୁତ!",
      
      // Common
      "common.loading": "ଲୋଡ୍ ହେଉଛି...",
      "common.save": "ସେଭ୍ କରନ୍ତୁ",
      "common.cancel": "ବାତିଲ୍ କରନ୍ତୁ",
      "common.edit": "ସମ୍ପାଦନା କରନ୍ତୁ",
      "common.delete": "ଡିଲିଟ୍ କରନ୍ତୁ",
      "common.search": "ଖୋଜନ୍ତୁ",
      "common.filter": "ଫିଲ୍ଟର",
      "common.sort": "ସର୍ଟ କରନ୍ତୁ",
      
      // Footer
      "footer.madeWith": "ସହିତ ତିଆରି",
      "footer.forSuccess": "ଆପଣଙ୍କ କ୍ୟାରିୟର ସଫଳତା ପାଇଁ",
      "footer.rights": "ସମସ୍ତ ଅଧିକାର ସଂରକ୍ଷିତ"
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    debug: false,
    interpolation: {
      escapeValue: false
    },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage']
    }
  });

export default i18n;