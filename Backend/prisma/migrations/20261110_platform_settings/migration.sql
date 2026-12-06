-- Platform Settings table for admin dashboard configuration

CREATE TABLE IF NOT EXISTS platform_settings (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by VARCHAR(36),
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Add foreign key if users table exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
    ALTER TABLE platform_settings 
    ADD CONSTRAINT fk_platform_settings_updated_by 
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_platform_settings_updated_at ON platform_settings(updated_at DESC);

COMMENT ON TABLE platform_settings IS 'Platform-wide configuration managed through admin dashboard';
COMMENT ON COLUMN platform_settings.key IS 'Setting key (e.g., enableRegistration, maxLoginAttempts)';
COMMENT ON COLUMN platform_settings.value IS 'JSON-encoded setting value';
COMMENT ON COLUMN platform_settings.updated_by IS 'Admin user who last updated this setting';
