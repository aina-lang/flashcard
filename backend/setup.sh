#!/bin/bash

echo "🚀 Démarrage des conteneurs..."
docker-compose up -d

echo "⏳ Attente du démarrage d'Ollama..."
until curl -s http://localhost:11434/api/tags > /dev/null; do
  sleep 2
done

echo "📦 Téléchargement de Llama 3.2 (Texte)..."
docker-compose exec ollama ollama pull llama3.2:3b

echo "📦 Téléchargement de LLaVA (Vision)..."
docker-compose exec ollama ollama pull llava

echo "✅ Environnement prêt !"
echo "🔗 API: http://localhost:8000"
echo "🔗 Ollama: http://localhost:11434"
