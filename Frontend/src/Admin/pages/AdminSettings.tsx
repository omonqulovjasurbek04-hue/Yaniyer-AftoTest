import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Save, RefreshCw, AlertTriangle } from "lucide-react";
import { settingsService, type PlatformSettings } from "@/services/platform.service";
import { useLoad } from "@/hooks/useLoad";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { toast } from "sonner";

interface SettingSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

function SettingSection({ title, description, children }: SettingSectionProps) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
        {description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p>}
      </div>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
}

interface SettingRowProps {
  label: string;
  description?: string;
  children: React.ReactNode;
}

function SettingRow({ label, description, children }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
        {description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      <div className="shrink-0">
        {children}
      </div>
    </div>
  );
}

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

function Toggle({ checked, onChange, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`
        relative inline-flex h-6 w-11 items-center rounded-full transition-colors
        ${checked ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      <span
        className={`
          inline-block h-4 w-4 transform rounded-full bg-white transition-transform
          ${checked ? 'translate-x-6' : 'translate-x-1'}
        `}
      />
    </button>
  );
}

interface InputProps {
  type?: 'text' | 'number' | 'email';
  value: string | number;
  onChange: (value: string | number) => void;
  placeholder?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  className?: string;
}

function Input({ type = 'text', value, onChange, placeholder, min, max, disabled, className = '' }: InputProps) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)}
      placeholder={placeholder}
      min={min}
      max={max}
      disabled={disabled}
      className={`
        rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800
        px-3 py-1.5 text-sm text-slate-900 dark:text-white
        focus:outline-none focus:ring-2 focus:ring-blue-500
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
    />
  );
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}

function Select({ value, onChange, options, disabled }: SelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={`
        rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800
        px-3 py-1.5 text-sm text-slate-900 dark:text-white
        focus:outline-none focus:ring-2 focus:ring-blue-500
        disabled:opacity-50 disabled:cursor-not-allowed
      `}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}

export default function AdminSettings() {
  const { t } = useTranslation();
  const settings = useLoad(() => settingsService.get(), []);
  const [localSettings, setLocalSettings] = useState<PlatformSettings | null>(null);
  const [saving, setSaving] = useState(false);
  
  const s = localSettings || settings.data;
  const hasChanges = localSettings !== null;

  const updateSetting = <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => {
    if (!settings.data) return;
    setLocalSettings({ ...(localSettings || settings.data), [key]: value });
  };

  const handleSave = async () => {
    if (!localSettings) return;
    setSaving(true);
    try {
      await settingsService.update(localSettings);
      toast.success(t("admin.common.saved"));
      setLocalSettings(null);
      await settings.reload();
    } catch (error) {
      toast.error(t("admin.common.error"));
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!confirm(t("admin.settings.confirmReset"))) return;
    setSaving(true);
    try {
      await settingsService.reset();
      toast.success(t("admin.settings.resetSuccess"));
      setLocalSettings(null);
      await settings.reload();
    } catch (error) {
      toast.error(t("admin.common.error"));
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (settings.loading && !s) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-96 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (settings.error) {
    return <ErrorState message={settings.error} onRetry={settings.reload} />;
  }

  if (!s) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t("admin.settings.title")}</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t("admin.settings.subtitle")}</p>
        </div>
        <div className="flex items-center gap-3">
          {hasChanges && (
            <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              {t("admin.settings.unsavedChanges")}
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={handleReset}
            disabled={saving}
          >
            {t("admin.settings.reset")}
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Save className="h-4 w-4" />}
            onClick={handleSave}
            loading={saving}
            disabled={!hasChanges}
          >
            {t("admin.common.save")}
          </Button>
        </div>
      </div>

      {/* General Settings */}
      <SettingSection title={t("admin.settings.general")} description={t("admin.settings.generalDesc")}>
        <SettingRow label={t("admin.settings.siteName")}>
          <Input
            value={s.siteName}
            onChange={(v) => updateSetting('siteName', String(v))}
            placeholder="E-Avto Test"
            className="w-64"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.siteDescription")}>
          <Input
            value={s.siteDescription || ''}
            onChange={(v) => updateSetting('siteDescription', String(v))}
            placeholder={t("admin.settings.siteDescPlaceholder")}
            className="w-64"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.supportEmail")}>
          <Input
            type="email"
            value={s.supportEmail || ''}
            onChange={(v) => updateSetting('supportEmail', String(v))}
            placeholder="support@example.com"
            className="w-64"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.supportPhone")}>
          <Input
            value={s.supportPhone || ''}
            onChange={(v) => updateSetting('supportPhone', String(v))}
            placeholder="+998 90 123 45 67"
            className="w-64"
          />
        </SettingRow>
      </SettingSection>

      {/* Authentication Features */}
      <SettingSection title={t("admin.settings.authentication")} description={t("admin.settings.authenticationDesc")}>
        <SettingRow label={t("admin.settings.enableRegistration")} description={t("admin.settings.enableRegistrationDesc")}>
          <Toggle
            checked={s.enableRegistration}
            onChange={(v) => updateSetting('enableRegistration', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.enableGoogleAuth")} description={t("admin.settings.enableGoogleAuthDesc")}>
          <Toggle
            checked={s.enableGoogleAuth}
            onChange={(v) => updateSetting('enableGoogleAuth', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.enableEmailVerification")} description={t("admin.settings.enableEmailVerificationDesc")}>
          <Toggle
            checked={s.enableEmailVerification}
            onChange={(v) => updateSetting('enableEmailVerification', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.requireEmailVerification")} description={t("admin.settings.requireEmailVerificationDesc")}>
          <Toggle
            checked={s.requireEmailVerification}
            onChange={(v) => updateSetting('requireEmailVerification', v)}
            disabled={!s.enableEmailVerification}
          />
        </SettingRow>
      </SettingSection>

      {/* Test Settings */}
      <SettingSection title={t("admin.settings.testSettings")} description={t("admin.settings.testSettingsDesc")}>
        <SettingRow label={t("admin.settings.defaultTestDuration")} description={t("admin.settings.durationInSeconds")}>
          <Input
            type="number"
            value={s.defaultTestDuration}
            onChange={(v) => updateSetting('defaultTestDuration', Number(v))}
            min={300}
            max={7200}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.defaultPassScore")} description={t("admin.settings.scoreInPercent")}>
          <Input
            type="number"
            value={s.defaultPassScore}
            onChange={(v) => updateSetting('defaultPassScore', Number(v))}
            min={50}
            max={100}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.defaultMaxMistakes")}>
          <Input
            type="number"
            value={s.defaultMaxMistakes}
            onChange={(v) => updateSetting('defaultMaxMistakes', Number(v))}
            min={0}
            max={20}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.enablePracticeMode")} description={t("admin.settings.enablePracticeModeDesc")}>
          <Toggle
            checked={s.enablePracticeMode}
            onChange={(v) => updateSetting('enablePracticeMode', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.enableTicketMode")} description={t("admin.settings.enableTicketModeDesc")}>
          <Toggle
            checked={s.enableTicketMode}
            onChange={(v) => updateSetting('enableTicketMode', v)}
          />
        </SettingRow>
      </SettingSection>

      {/* Payment Settings */}
      <SettingSection title={t("admin.settings.paymentSettings")} description={t("admin.settings.paymentSettingsDesc")}>
        <SettingRow label={t("admin.settings.enablePayments")}>
          <Toggle
            checked={s.enablePayments}
            onChange={(v) => updateSetting('enablePayments', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.paymentProvider")}>
          <Select
            value={s.paymentProvider}
            onChange={(v) => updateSetting('paymentProvider', v as PlatformSettings['paymentProvider'])}
            options={[
              { value: 'mock', label: 'Mock (Test)' },
              { value: 'payme', label: 'Payme' },
              { value: 'click', label: 'Click' },
              { value: 'uzum', label: 'Uzum' },
            ]}
            disabled={!s.enablePayments}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.currency")}>
          <Select
            value={s.currency}
            onChange={(v) => updateSetting('currency', v as PlatformSettings['currency'])}
            options={[
              { value: 'UZS', label: 'UZS (сўм)' },
              { value: 'USD', label: 'USD ($)' },
            ]}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.minOrderAmount")}>
          <Input
            type="number"
            value={s.minOrderAmount}
            onChange={(v) => updateSetting('minOrderAmount', Number(v))}
            min={0}
            className="w-32"
          />
        </SettingRow>
      </SettingSection>

      {/* Notification Settings */}
      <SettingSection title={t("admin.settings.notificationSettings")} description={t("admin.settings.notificationSettingsDesc")}>
        <SettingRow label={t("admin.settings.enableEmailNotifications")}>
          <Toggle
            checked={s.enableEmailNotifications}
            onChange={(v) => updateSetting('enableEmailNotifications', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.enableInAppNotifications")}>
          <Toggle
            checked={s.enableInAppNotifications}
            onChange={(v) => updateSetting('enableInAppNotifications', v)}
          />
        </SettingRow>
      </SettingSection>

      {/* Security Settings */}
      <SettingSection title={t("admin.settings.securitySettings")} description={t("admin.settings.securitySettingsDesc")}>
        <SettingRow label={t("admin.settings.enableTwoFactor")}>
          <Toggle
            checked={s.enableTwoFactor}
            onChange={(v) => updateSetting('enableTwoFactor', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.maxLoginAttempts")}>
          <Input
            type="number"
            value={s.maxLoginAttempts}
            onChange={(v) => updateSetting('maxLoginAttempts', Number(v))}
            min={3}
            max={20}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.lockoutMinutes")}>
          <Input
            type="number"
            value={s.lockoutMinutes}
            onChange={(v) => updateSetting('lockoutMinutes', Number(v))}
            min={1}
            max={120}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.sessionTimeoutMinutes")}>
          <Input
            type="number"
            value={s.sessionTimeoutMinutes}
            onChange={(v) => updateSetting('sessionTimeoutMinutes', Number(v))}
            min={15}
            max={1440}
            className="w-32"
          />
        </SettingRow>
      </SettingSection>

      {/* Media Settings */}
      <SettingSection title={t("admin.settings.mediaSettings")} description={t("admin.settings.mediaSettingsDesc")}>
        <SettingRow label={t("admin.settings.enableVideoUpload")}>
          <Toggle
            checked={s.enableVideoUpload}
            onChange={(v) => updateSetting('enableVideoUpload', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.maxVideoSizeMB")}>
          <Input
            type="number"
            value={s.maxVideoSizeMB}
            onChange={(v) => updateSetting('maxVideoSizeMB', Number(v))}
            min={10}
            max={2000}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.maxImageSizeMB")}>
          <Input
            type="number"
            value={s.maxImageSizeMB}
            onChange={(v) => updateSetting('maxImageSizeMB', Number(v))}
            min={1}
            max={50}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.enableDirectDelivery")} description={t("admin.settings.enableDirectDeliveryDesc")}>
          <Toggle
            checked={s.enableDirectDelivery}
            onChange={(v) => updateSetting('enableDirectDelivery', v)}
          />
        </SettingRow>
      </SettingSection>

      {/* Leaderboard Settings */}
      <SettingSection title={t("admin.settings.leaderboardSettings")}>
        <SettingRow label={t("admin.settings.enableLeaderboard")}>
          <Toggle
            checked={s.enableLeaderboard}
            onChange={(v) => updateSetting('enableLeaderboard', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.leaderboardCacheSeconds")}>
          <Input
            type="number"
            value={s.leaderboardCacheSeconds}
            onChange={(v) => updateSetting('leaderboardCacheSeconds', Number(v))}
            min={0}
            max={3600}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.leaderboardOptInRequired")} description={t("admin.settings.leaderboardOptInRequiredDesc")}>
          <Toggle
            checked={s.leaderboardOptInRequired}
            onChange={(v) => updateSetting('leaderboardOptInRequired', v)}
          />
        </SettingRow>
      </SettingSection>

      {/* Maintenance Settings */}
      <SettingSection title={t("admin.settings.maintenance")}>
        <SettingRow label={t("admin.settings.maintenanceMode")} description={t("admin.settings.maintenanceModeDesc")}>
          <Toggle
            checked={s.maintenanceMode}
            onChange={(v) => updateSetting('maintenanceMode', v)}
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.maintenanceMessage")}>
          <Input
            value={s.maintenanceMessage || ''}
            onChange={(v) => updateSetting('maintenanceMessage', String(v))}
            placeholder={t("admin.settings.maintenanceMessagePlaceholder")}
            className="w-64"
            disabled={!s.maintenanceMode}
          />
        </SettingRow>
      </SettingSection>

      {/* Limits */}
      <SettingSection title={t("admin.settings.limits")} description={t("admin.settings.limitsDesc")}>
        <SettingRow label={t("admin.settings.maxCoursesPerUser")}>
          <Input
            type="number"
            value={s.maxCoursesPerUser}
            onChange={(v) => updateSetting('maxCoursesPerUser', Number(v))}
            min={1}
            max={100}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.maxTestsPerDay")}>
          <Input
            type="number"
            value={s.maxTestsPerDay}
            onChange={(v) => updateSetting('maxTestsPerDay', Number(v))}
            min={1}
            max={1000}
            className="w-32"
          />
        </SettingRow>
        <SettingRow label={t("admin.settings.maxGroupSize")}>
          <Input
            type="number"
            value={s.maxGroupSize}
            onChange={(v) => updateSetting('maxGroupSize', Number(v))}
            min={5}
            max={100}
            className="w-32"
          />
        </SettingRow>
      </SettingSection>
    </div>
  );
}
