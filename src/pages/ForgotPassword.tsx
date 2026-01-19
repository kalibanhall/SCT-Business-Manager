import { useState } from 'react';
import { useApp } from '../context/AppContext';

export default function ForgotPassword() {
  const { state, dispatch } = useApp();
  const [username, setUsername] = useState('');
  const [step, setStep] = useState(1);
  const [secretAnswer, setSecretAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [user, setUser] = useState(null as any);

  const handleFindUser = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const found = state.users.find(u => u.username === username);
    if (!found) {
      setError("Utilisateur introuvable");
      return;
    }
    setUser(found);
    setStep(2);
  };

  const handleCheckAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (user.secretAnswer.trim().toLowerCase() !== secretAnswer.trim().toLowerCase()) {
      setError('Réponse incorrecte');
      return;
    }
    setStep(3);
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }
    if (newPassword.length < 4) {
      setError('Le mot de passe doit contenir au moins 4 caractères');
      return;
    }
    dispatch({ type: 'UPDATE_USER', payload: { ...user, password: newPassword } });
    setSuccess('Mot de passe réinitialisé avec succès !');
    setStep(4);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6">Récupération du mot de passe</h2>
        {step === 1 && (
          <form onSubmit={handleFindUser} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom d'utilisateur</label>
              <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="input-field" required />
            </div>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">{error}</div>}
            <button type="submit" className="w-full btn-primary py-3">Suivant</button>
          </form>
        )}
        {step === 2 && user && (
          <form onSubmit={handleCheckAnswer} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Question secrète</label>
              <input type="text" value={user.secretQuestion} className="input-field" disabled />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Votre réponse</label>
              <input type="text" value={secretAnswer} onChange={e => setSecretAnswer(e.target.value)} className="input-field" required />
            </div>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">{error}</div>}
            <button type="submit" className="w-full btn-primary py-3">Vérifier</button>
          </form>
        )}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nouveau mot de passe</label>
              <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirmer le mot de passe</label>
              <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="input-field" required />
            </div>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">{error}</div>}
            <button type="submit" className="w-full btn-primary py-3">Réinitialiser</button>
          </form>
        )}
        {step === 4 && (
          <div className="text-green-600 text-center font-bold text-lg">{success}</div>
        )}
      </div>
    </div>
  );
}
