# Musique et son — séquence 6

La composition originale est une partition de chambre : violoncelle, cordes, harpe, piano, cors graves et timbales. Les trois pistes synchronisées sont rendues hors ligne avec FluidSynth et GeneralUser GS 2.0.3 ; le navigateur ne charge que les OGG/MP3 locaux. Aucun service, compte, abonnement ou appel API pendant le jeu.

La partition éditable détaillée et la banque vérifiée sont dans `source/audio/`, avec sa licence, son empreinte et sa provenance. La composition et les effets synthétisés du projet restent CC0 ; les échantillons instrumentaux ne sont pas revendiqués comme originaux ou CC0. Voir `GENERALUSER-LICENSE.txt`.

La porte possède ses appels, refus et mouvement mécanique ; le Carillon annonce son gardien par une cloche grave. Les effets des armes, contacts, matières, gardes et parades utilisent leurs événements réels, avec spatialisation, plafond de voix et baisse musicale sur les avertissements. Le mix doit encore être écouté et réglé sur appareils physiques. Il ne s’agit pas d’un orchestre enregistré pour le projet ou de voix d’acteurs.

Fabriquer : `python3 refonte/2026/scripts/author_audio.py` (FluidSynth partagé + NumPy + FFmpeg + banque vérifiée). La version publiée est protégée contre reconstruction.
