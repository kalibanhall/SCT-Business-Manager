import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { LogoWhiteSVG } from '../assets/logo';
import { Eye, EyeOff, UserPlus, LogIn } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [secretQuestion, setSecretQuestion] = useState('');
  const [secretAnswer, setSecretAnswer] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const { state, login, dispatch } = useApp();
  const navigate = useNavigate();

  const hasUsers = state.users.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const user = login(username, password);
    if (user) {
      navigate('/');
    } else {
      setError('Identifiant (nom d\'utilisateur ou email) ou mot de passe incorrect');
    }
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (password.length < 4) {
      setError('Le mot de passe doit contenir au moins 4 caractères');
      return;
    }

    if (state.users.some(u => u.username === username)) {
      setError('Ce nom d\'utilisateur existe déjà');
      return;
    }

    const newUser = {
      id: uuidv4(),
      username,
      fullName,
      email,
      password,
      secretQuestion,
      secretAnswer,
      role: 'admin' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_USER', payload: newUser });
    
    // Connexion automatique après création
    const user = login(username, password);
    if (user) {
      navigate('/');
    }
  };

  // Afficher le formulaire de création si aucun utilisateur n'existe
  const showCreateForm = !hasUsers || isCreatingAccount;

  return (
    <div className="min-h-screen bg-gradient-login flex items-center justify-center p-4">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-20 w-64 h-64 bg-white rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-white rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo Card */}
        <div className="bg-blue-600 rounded-t-2xl p-8 text-center">
          <div className="flex justify-center mb-4">
            <LogoWhiteSVG className="w-56 h-28" />
          </div>
          <h1 className="text-2xl font-bold text-white">Source Creative Training</h1>
          <p className="text-blue-200 mt-1">Système de Comptabilité</p>
        </div>

        {/* Login/Create Form */}
        <div className="bg-white rounded-b-2xl p-8 shadow-2xl">
          {showCreateForm ? (
            <>
              <h2 className="text-2xl font-bold text-center text-gray-800 mb-2">
                {!hasUsers ? 'Créer le premier compte' : 'Créer un compte'}
              </h2>
              {!hasUsers && (
                <p className="text-center text-gray-500 text-sm mb-6">
                  Bienvenue ! Créez votre compte administrateur pour commencer.
                </p>
              )}

              <form onSubmit={handleCreateAccount} className="space-y-4">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Question secrète *
                                  </label>
                                  <input
                                    type="text"
                                    value={secretQuestion}
                                    onChange={(e) => setSecretQuestion(e.target.value)}
                                    placeholder="Ex: Quel est le nom de votre premier animal ?"
                                    className="input-field"
                                    required
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Réponse à la question secrète *
                                  </label>
                                  <input
                                    type="text"
                                    value={secretAnswer}
                                    onChange={(e) => setSecretAnswer(e.target.value)}
                                    placeholder="Votre réponse secrète"
                                    className="input-field"
                                    required
                                  />
                                </div>
                {error && (
                  <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom complet *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex: Jean Dupont"
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Ex: jean@sourcecreative.cd"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom d'utilisateur *
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ex: jean"
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mot de passe *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 4 caractères"
                      className="input-field pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Confirmer le mot de passe *
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Répétez le mot de passe"
                    className="input-field"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full btn-primary justify-center py-3 text-lg"
                >
                  <UserPlus size={20} />
                  Créer le compte
                </button>
              </form>

              {hasUsers && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingAccount(false);
                    setError('');
                  }}
                  className="w-full mt-4 text-sm text-blue-600 hover:text-blue-800 transition-colors"
                >
                  ← Retour à la connexion
                </button>
              )}
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">Connexion</h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom d'utilisateur ou Email
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Entrez votre nom d'utilisateur ou email"
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Entrez votre mot de passe"
                      className="input-field pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full btn-primary justify-center py-3 text-lg"
                >
                  <LogIn size={20} />
                  Se connecter
                </button>
              </form>

              {/* Lien pour créer un nouveau compte */}
              <div className="mt-6 text-center">
                <p className="text-gray-500 text-sm mb-2">Pas encore de compte ?</p>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingAccount(true);
                    setError('');
                    setUsername('');
                    setPassword('');
                  }}
                  className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
                >
                  Créer un nouveau compte
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Voulez-vous réinitialiser toutes les données ? Cette action est irréversible.')) {
                      localStorage.removeItem('sct-app-state');
                      window.location.reload();
                    }
                  }}
                  className="w-full text-sm text-gray-500 hover:text-red-600 transition-colors"
                >
                  Problème de connexion ? Réinitialiser les données
                </button>
                <a
                  href="/forgot-password"
                  className="w-full text-sm text-blue-600 hover:text-blue-800 text-center block"
                >
                  Mot de passe oublié ?
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
