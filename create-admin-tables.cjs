const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function createTables() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Permissions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS permissions (
        id SERIAL PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP
      )
    `);
    console.log('Created permissions table');

    // System roles table
    await client.query(`
      CREATE TABLE IF NOT EXISTS system_roles (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        description TEXT,
        scope TEXT NOT NULL,
        is_system_role BOOLEAN NOT NULL DEFAULT false,
        priority INTEGER NOT NULL DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP
      )
    `);
    console.log('Created system_roles table');

    // Role permissions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS role_permissions (
        id SERIAL PRIMARY KEY,
        role_id INTEGER NOT NULL REFERENCES system_roles(id) ON DELETE CASCADE,
        permission_code TEXT NOT NULL REFERENCES permissions(code) ON DELETE CASCADE,
        constraints JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS unique_role_permission ON role_permissions(role_id, permission_code)
    `);
    console.log('Created role_permissions table');

    // User roles table
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_roles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role_id INTEGER NOT NULL REFERENCES system_roles(id) ON DELETE CASCADE,
        company_id INTEGER REFERENCES coaching_companies(id) ON DELETE CASCADE,
        assigned_by INTEGER REFERENCES users(id),
        expires_at TIMESTAMP,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP
      )
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS unique_user_role_company ON user_roles(user_id, role_id, company_id)
    `);
    console.log('Created user_roles table');

    // Company admins table
    await client.query(`
      CREATE TABLE IF NOT EXISTS company_admins (
        id SERIAL PRIMARY KEY,
        company_id INTEGER NOT NULL REFERENCES coaching_companies(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        is_owner BOOLEAN NOT NULL DEFAULT false,
        admin_level TEXT NOT NULL DEFAULT 'admin',
        permissions JSONB,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP
      )
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS unique_company_admin ON company_admins(company_id, user_id)
    `);
    console.log('Created company_admins table');

    // Feature flag categories table
    await client.query(`
      CREATE TABLE IF NOT EXISTS feature_flag_categories (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        description TEXT,
        display_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Created feature_flag_categories table');

    // Feature flag audit table
    await client.query(`
      CREATE TABLE IF NOT EXISTS feature_flag_audit (
        id SERIAL PRIMARY KEY,
        feature_flag_id INTEGER NOT NULL REFERENCES feature_flags(id) ON DELETE CASCADE,
        actor_user_id INTEGER NOT NULL REFERENCES users(id),
        scope_type TEXT NOT NULL,
        target_id INTEGER,
        change_type TEXT NOT NULL,
        previous_value JSONB,
        new_value JSONB,
        reason TEXT,
        ip_address TEXT,
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Created feature_flag_audit table');

    // User sessions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id SERIAL PRIMARY KEY,
        session_token TEXT NOT NULL UNIQUE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        company_id INTEGER REFERENCES coaching_companies(id),
        ip_address TEXT,
        user_agent TEXT,
        device_type TEXT,
        browser TEXT,
        os TEXT,
        location JSONB,
        is_active BOOLEAN NOT NULL DEFAULT true,
        last_seen_at TIMESTAMP DEFAULT NOW(),
        expires_at TIMESTAMP,
        revoked_at TIMESTAMP,
        revoked_by INTEGER REFERENCES users(id),
        revoke_reason TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Created user_sessions table');

    // Session events table
    await client.query(`
      CREATE TABLE IF NOT EXISTS session_events (
        id SERIAL PRIMARY KEY,
        session_id INTEGER REFERENCES user_sessions(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        event_type TEXT NOT NULL,
        ip_address TEXT,
        user_agent TEXT,
        metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Created session_events table');

    // API usage logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS api_usage_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        company_id INTEGER REFERENCES coaching_companies(id),
        session_id INTEGER REFERENCES user_sessions(id),
        route TEXT NOT NULL,
        method TEXT NOT NULL,
        status_code INTEGER,
        latency_ms INTEGER,
        request_size INTEGER,
        response_size INTEGER,
        ip_address TEXT,
        user_agent TEXT,
        error_message TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Created api_usage_logs table');

    // Feature usage table
    await client.query(`
      CREATE TABLE IF NOT EXISTS feature_usage (
        id SERIAL PRIMARY KEY,
        feature_key TEXT NOT NULL,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        company_id INTEGER REFERENCES coaching_companies(id) ON DELETE CASCADE,
        usage_count INTEGER NOT NULL DEFAULT 1,
        last_used_at TIMESTAMP DEFAULT NOW(),
        metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP
      )
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS unique_feature_user_company ON feature_usage(feature_key, user_id, company_id)
    `);
    console.log('Created feature_usage table');

    // Page views table
    await client.query(`
      CREATE TABLE IF NOT EXISTS page_views (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        company_id INTEGER REFERENCES coaching_companies(id) ON DELETE CASCADE,
        session_id INTEGER REFERENCES user_sessions(id) ON DELETE CASCADE,
        path TEXT NOT NULL,
        referrer TEXT,
        duration_ms INTEGER,
        scroll_depth INTEGER,
        metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Created page_views table');

    // Company usage rollup table
    await client.query(`
      CREATE TABLE IF NOT EXISTS company_usage_rollup (
        id SERIAL PRIMARY KEY,
        company_id INTEGER NOT NULL REFERENCES coaching_companies(id) ON DELETE CASCADE,
        period TEXT NOT NULL,
        period_start TIMESTAMP NOT NULL,
        period_end TIMESTAMP NOT NULL,
        metrics JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS unique_company_period ON company_usage_rollup(company_id, period, period_start)
    `);
    console.log('Created company_usage_rollup table');

    // Platform analytics rollup table
    await client.query(`
      CREATE TABLE IF NOT EXISTS platform_analytics_rollup (
        id SERIAL PRIMARY KEY,
        period TEXT NOT NULL,
        period_start TIMESTAMP NOT NULL,
        period_end TIMESTAMP NOT NULL,
        metrics JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS unique_platform_period ON platform_analytics_rollup(period, period_start)
    `);
    console.log('Created platform_analytics_rollup table');

    // Company settings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS company_settings (
        id SERIAL PRIMARY KEY,
        company_id INTEGER NOT NULL REFERENCES coaching_companies(id) ON DELETE CASCADE UNIQUE,
        timezone TEXT DEFAULT 'UTC',
        locale TEXT DEFAULT 'en-US',
        date_format TEXT DEFAULT 'MM/DD/YYYY',
        billing_plan TEXT DEFAULT 'free',
        billing_status TEXT DEFAULT 'trial',
        seat_limit INTEGER DEFAULT 5,
        current_seats INTEGER DEFAULT 0,
        storage_limit INTEGER DEFAULT 1000,
        storage_used INTEGER DEFAULT 0,
        feature_overrides JSONB,
        branding JSONB,
        notifications JSONB,
        security JSONB,
        trial_ends_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP
      )
    `);
    console.log('Created company_settings table');

    // Company invitations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS company_invitations (
        id SERIAL PRIMARY KEY,
        company_id INTEGER NOT NULL REFERENCES coaching_companies(id) ON DELETE CASCADE,
        email TEXT NOT NULL,
        role_id INTEGER REFERENCES system_roles(id),
        invited_by INTEGER NOT NULL REFERENCES users(id),
        token TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'pending',
        expires_at TIMESTAMP NOT NULL,
        accepted_at TIMESTAMP,
        accepted_by_user_id INTEGER REFERENCES users(id),
        metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Created company_invitations table');

    // Audit logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        actor_user_id INTEGER NOT NULL REFERENCES users(id),
        company_id INTEGER REFERENCES coaching_companies(id),
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id INTEGER,
        previous_state JSONB,
        new_state JSONB,
        diff JSONB,
        ip_address TEXT,
        user_agent TEXT,
        severity TEXT DEFAULT 'info',
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Created audit_logs table');

    await client.query('COMMIT');
    console.log('All tables created successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating tables:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

createTables();
