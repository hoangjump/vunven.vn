'use client';

import { useEffect, useState, useCallback } from 'react';
import { mfaService, MfaStatus, MfaSetupResponse } from '@/lib/api';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Key,
  Copy,
  Check,
  X,
  Smartphone,
  Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function SecuritySettings() {
  const [mfaStatus, setMfaStatus] = useState<MfaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [setupStep, setSetupStep] = useState<'none' | 'qr' | 'verify'>('none');
  const [setupData, setSetupData] = useState<MfaSetupResponse | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchMfaStatus();
  }, []);

  const fetchMfaStatus = useCallback(async () => {
    try {
      const status = await mfaService.getStatus();
      setMfaStatus(status);
    } catch (error) {
      console.error('Failed to fetch MFA status:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSetupMFA = async () => {
    try {
      setError('');
      const data = await mfaService.setupTOTP();
      setSetupData(data);
      setSetupStep('qr');
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to setup MFA');
    }
  };

  const handleVerifyMFA = async () => {
    if (!verifyCode || verifyCode.length !== 6) {
      setError('Please enter a 6-digit code');
      return;
    }

    try {
      setError('');
      await mfaService.verifyTOTP(verifyCode);
      setSuccess('Code verified! Now enable MFA.');
      setSetupStep('verify');
    } catch (error: any) {
      setError(error.response?.data?.message || 'Invalid code');
    }
  };

  const handleEnableMFA = async () => {
    if (!verifyCode || verifyCode.length !== 6) {
      setError('Please enter a 6-digit code to confirm');
      return;
    }

    try {
      setError('');
      await mfaService.enableMFA(verifyCode, 'totp', setupData?.backupCodes);
      setSuccess('MFA enabled successfully!');
      setSetupStep('none');
      setSetupData(null);
      setVerifyCode('');
      fetchMfaStatus();
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to enable MFA');
    }
  };

  const handleDisableMFA = async () => {
    if (!disableCode || disableCode.length !== 6) {
      setError('Please enter your current MFA code to disable');
      return;
    }

    if (!confirm('Are you sure you want to disable MFA? This will reduce your account security.')) {
      return;
    }

    try {
      setError('');
      await mfaService.disableMFA(disableCode);
      setSuccess('MFA disabled successfully');
      setDisableCode('');
      fetchMfaStatus();
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to disable MFA');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Header */}
      <div className="flex items-center justify-between pb-6 border-b">
        <div className="flex items-center gap-3">
          {mfaStatus?.isEnabled ? (
            <div className="p-3 bg-green-100 rounded-full">
              <ShieldCheck className="h-6 w-6 text-green-600" />
            </div>
          ) : (
            <div className="p-3 bg-yellow-100 rounded-full">
              <ShieldAlert className="h-6 w-6 text-yellow-600" />
            </div>
          )}
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Two-Factor Authentication
            </h3>
            <p className="text-sm text-gray-500">
              {mfaStatus?.isEnabled
                ? 'Your account is protected with 2FA'
                : 'Enable 2FA to secure your account'}
            </p>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-full text-sm font-medium ${
          mfaStatus?.isEnabled
            ? 'bg-green-100 text-green-700'
            : 'bg-yellow-100 text-yellow-700'
        }`}>
          {mfaStatus?.isEnabled ? 'Enabled' : 'Disabled'}
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <X className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          <Check className="h-4 w-4" />
          <span>{success}</span>
        </div>
      )}

      {/* MFA Disabled State */}
      {!mfaStatus?.isEnabled && setupStep === 'none' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <ShieldAlert className="h-6 w-6 text-yellow-600 mt-1" />
            <div className="flex-1">
              <h4 className="font-semibold text-yellow-800 mb-2">
                Protect your account with 2FA
              </h4>
              <p className="text-sm text-yellow-700 mb-4">
                Two-factor authentication adds an extra layer of security to your account.
                You&apos;ll need to enter a code from your authenticator app when signing in.
              </p>
              <Button onClick={handleSetupMFA} className="bg-yellow-600 hover:bg-yellow-700">
                <Smartphone className="h-4 w-4 mr-2" />
                Set up Authenticator App
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Setup Step 1: QR Code */}
      {setupStep === 'qr' && setupData && (
        <div className="border rounded-xl p-6">
          <h4 className="font-semibold text-gray-900 mb-4">Step 1: Scan QR Code</h4>
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1">
              <p className="text-sm text-gray-600 mb-4">
                1. Install an authenticator app (Google Authenticator, Authy, etc.)
              </p>
              <p className="text-sm text-gray-600 mb-4">
                2. Scan this QR code with the app
              </p>
              <div className="bg-white p-4 rounded-lg border inline-block">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(setupData.qrCodeUrl)}`}
                  alt="QR Code"
                  className="w-48 h-48"
                />
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600 mb-4">
                Or enter this code manually:
              </p>
              <div className="bg-gray-100 p-3 rounded-lg font-mono text-sm break-all mb-2">
                {setupData.secret}
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(setupData.secret)}
                className="mb-6"
              >
                {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                {copied ? 'Copied!' : 'Copy'}
              </Button>

              <p className="text-sm font-medium text-gray-900 mb-2">Verify & Enable</p>
              <p className="text-sm text-gray-600 mb-3">
                Enter the 6-digit code from your authenticator app:
              </p>
              <Input
                type="text"
                placeholder="123456"
                maxLength={6}
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ''))}
                className="mb-3"
              />
              <div className="flex gap-2">
                <Button onClick={handleVerifyMFA}>Verify</Button>
                <Button variant="outline" onClick={() => setSetupStep('none')}>
                  Cancel
                </Button>
              </div>
            </div>
          </div>

          {/* Backup Codes */}
          <details className="mt-6 border-t pt-4">
            <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
              View Backup Codes (Save these!)
            </summary>
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700 mb-3">
                ⚠️ Save these backup codes securely. You can use them to access your account if you lose your authenticator device.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {setupData.backupCodes.map((code, index) => (
                  <code key={index} className="bg-white p-2 rounded text-sm font-mono">
                    {code}
                  </code>
                ))}
              </div>
            </div>
          </details>
        </div>
      )}

      {/* Setup Step 2: Final Enable */}
      {setupStep === 'verify' && setupData && (
        <div className="border rounded-xl p-6">
          <h4 className="font-semibold text-gray-900 mb-4">Step 2: Enable MFA</h4>
          <p className="text-sm text-gray-600 mb-4">
            Almost done! Enter the code from your authenticator app one more time to enable MFA:
          </p>
          <Input
            type="text"
            placeholder="123456"
            maxLength={6}
            value={verifyCode}
            onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ''))}
            className="mb-3 max-w-xs"
          />
          <div className="flex gap-2">
            <Button onClick={handleEnableMFA}>Enable MFA</Button>
            <Button variant="outline" onClick={() => setSetupStep('none')}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* MFA Enabled State */}
      {mfaStatus?.isEnabled && setupStep === 'none' && (
        <div className="border rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-green-100 rounded-full">
              <Check className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">MFA is Enabled</h4>
              <p className="text-sm text-gray-600">
                Type: {mfaStatus.mfaType === 'totp' ? 'Authenticator App' : 'Telegram'}
              </p>
            </div>
          </div>

          {mfaStatus.hasBackupCodes && (
            <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 mb-4">
              <Key className="h-4 w-4" />
              <span className="text-sm">
                You have backup codes available. Make sure to store them securely.
              </span>
            </div>
          )}

          <div className="border-t pt-4">
            <p className="text-sm font-medium text-gray-900 mb-2">Disable MFA</p>
            <p className="text-sm text-gray-600 mb-3">
              Enter your current MFA code to disable two-factor authentication:
            </p>
            <Input
              type="text"
              placeholder="123456"
              maxLength={6}
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ''))}
              className="mb-3 max-w-xs"
            />
            <Button variant="destructive" onClick={handleDisableMFA}>
              <Lock className="h-4 w-4 mr-2" />
              Disable MFA
            </Button>
          </div>
        </div>
      )}

      {/* Security Tips */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Security Tips
        </h4>
        <ul className="text-sm text-blue-800 space-y-2">
          <li>• Keep your backup codes in a secure location</li>
          <li>• Use a strong, unique password for your account</li>
          <li>• Don&apos;t share your MFA codes with anyone</li>
          <li>• Regularly check your security events log</li>
        </ul>
      </div>
    </div>
  );
}
