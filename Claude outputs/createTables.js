const pool = require("../config/db").promise;
const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");

// ==========================
// HELPER: convert an ENUM service_type column to TEXT
// (for tables created before service types became dynamic)
// ==========================
const ensureServiceTypeIsText = async (tableName) => {
  const [cols] = await pool.query(
    `SHOW COLUMNS FROM \`${tableName}\` LIKE 'service_type'`
  );
  if (cols.length > 0 && String(cols[0].Type).toLowerCase().startsWith("enum")) {
    await pool.query(
      `ALTER TABLE \`${tableName}\` MODIFY service_type TEXT NULL`
    );
    console.log(`${tableName}.service_type changed from ENUM to TEXT`);
  }
};

// ==========================
// USERS TABLE
// ==========================
const createUsersTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_admins (
      admin_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(100) UNIQUE,
      full_name VARCHAR(150) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role VARCHAR(50),
      status BOOLEAN DEFAULT TRUE,
      image TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL
    )`
  );

  const [rows] = await pool.query("SELECT COUNT(*) AS count FROM crm_tbl_admins");
  if (rows[0].count === 0) {
    const hashedPassword = await bcrypt.hash("Password@123", 10);
    await pool.query(
      `INSERT INTO crm_tbl_admins
        (uuid, full_name, email, password, role, status, image)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [uuidv4(), "Anand", "ceo@eparivartan.com", hashedPassword, "Super Admin", true, null]
    );
    console.log("Default admin created");
  }
};

// ==========================
// ENQUIRIES TABLE
// ==========================
const createEnquiriesTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_enquiries (
      enquiry_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(100) UNIQUE NOT NULL,
      full_name VARCHAR(250),
      email VARCHAR(250) NULL DEFAULT NULL,
      phone_number VARCHAR(20),
      country_code VARCHAR(20) DEFAULT NULL,
      service_type TEXT NULL,
      website_url TEXT,
      source VARCHAR(100) DEFAULT '',
      message TEXT,
      status ENUM('New', 'Read', 'Hold', 'Dismissed', 'Converted') DEFAULT 'New',
      remarks TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL
    )`
  );

  // Ensure country_code column exists on already-created crm_tbl_enquiries tables
  const [enqCols] = await pool.query(
    `SHOW COLUMNS FROM crm_tbl_enquiries LIKE 'country_code'`
  );
  if (enqCols.length === 0) {
    await pool.query(
      `ALTER TABLE crm_tbl_enquiries
       ADD COLUMN country_code VARCHAR(20) DEFAULT NULL AFTER phone_number`
    );
  }

  // Convert service_type from ENUM to TEXT on already-created tables
  await ensureServiceTypeIsText("crm_tbl_enquiries");
};

// ==========================
// LEADS TABLE
// ==========================
const createLeadsTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_leads (
      lead_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) UNIQUE,
      full_name VARCHAR(100) NOT NULL,
      phone_number VARCHAR(20),
      email VARCHAR(250) NULL DEFAULT NULL,
      service_type TEXT NULL,
      lead_category ENUM(
        'Tech',
        'Social Media',
        'Renewals',
        'AMC'
      ) DEFAULT NULL,
      lead_status VARCHAR(50),
      website_url TEXT,
      source VARCHAR(255) DEFAULT NULL,
      message TEXT,
      country_code VARCHAR(20),
      enquiry_id INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL,
      converted_by INT NULL
    )`
  );

  // Ensure service_type column exists on already-created crm_tbl_leads tables
  const [cols] = await pool.query(
    `SHOW COLUMNS FROM crm_tbl_leads LIKE 'service_type'`
  );
  if (cols.length === 0) {
    await pool.query(
      `ALTER TABLE crm_tbl_leads
       ADD COLUMN service_type TEXT NULL AFTER email`
    );
  }

  // Convert service_type from ENUM to TEXT on already-created tables
  await ensureServiceTypeIsText("crm_tbl_leads");

  // Ensure lead_category column exists on already-created crm_tbl_leads tables
  const [catCols] = await pool.query(
    `SHOW COLUMNS FROM crm_tbl_leads LIKE 'lead_category'`
  );
  if (catCols.length === 0) {
    await pool.query(
      `ALTER TABLE crm_tbl_leads
       ADD COLUMN lead_category ENUM(
         'Tech',
         'Social Media',
         'Renewals',
         'AMC'
       ) DEFAULT NULL AFTER service_type`
    );
  }
};

// ==========================
// AI MODELS TABLE
// ==========================
const createAiModelsTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_aiModels (
      aimodel_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) NOT NULL UNIQUE,
      name VARCHAR(150) NOT NULL,
      provider VARCHAR(100),
      model_id VARCHAR(150),
      api_key TEXT,
      is_default BOOLEAN DEFAULT FALSE,
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      updated_by INT NULL
    )`
  );
};

// ==========================
// FOLLOWUPS TABLE
// ==========================
const createFollowupsTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_followups (
      followup_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(100) UNIQUE,
      followup_title VARCHAR(100) NOT NULL,
      followup_description TEXT,
      followup_datetime DATETIME NOT NULL,
      followup_mode ENUM('Call','Email','Whatsapp','Meeting') NOT NULL,
      followup_status ENUM('Pending','Completed','Reschedule','Cancelled') DEFAULT 'Pending',
      followup_priority ENUM('High','Medium','Low') DEFAULT 'Medium',

      lead_id INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_by INT NULL,
      updated_by INT NULL,

      INDEX (lead_id),

      FOREIGN KEY (lead_id)
      REFERENCES crm_tbl_leads(lead_id)
      ON DELETE CASCADE
    )`
  );
};

// ==========================
// FOLLOWUP SUMMARY TABLE
// ==========================
const createFollowupSummaryTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_followUpSummary (
      followup_summary_id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(250) UNIQUE NOT NULL,
      followup_id INT NOT NULL,
      conclusion_message TEXT NOT NULL,
      completed_at DATETIME NOT NULL,
      completed_by VARCHAR(100),

      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      created_by INT NULL,
      updated_by INT NULL,

      FOREIGN KEY (followup_id)
      REFERENCES crm_tbl_followups(followup_id)
      ON DELETE CASCADE
    )`
  );
};

// ==========================
// BOT SETTINGS & FAQS TABLES
// ==========================
const createBotSettingsTables = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_bot_faqs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      faq_id VARCHAR(100) UNIQUE,
      question TEXT NOT NULL,
      answer TEXT,
      is_action BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`
  );

  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_settings (
      setting_key VARCHAR(100) PRIMARY KEY,
      setting_value TEXT,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`
  );

  await pool.query(
    `INSERT IGNORE INTO crm_tbl_settings (setting_key, setting_value)
     VALUES ('bot_enabled', 'true')`
  );
};

// ==========================
// PROJECT DETAILS TABLE
// ==========================
const createProjectDetailsTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_project_details (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(100) UNIQUE NOT NULL,
      client_id INT NULL,
      project_id INT NULL,
      currency_type VARCHAR(20) DEFAULT 'INR',
      project_budget DECIMAL(15, 2) NULL DEFAULT 0.00,
      lead_id INT NULL,
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_by INT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX (client_id),
      INDEX (project_id),
      INDEX (lead_id),

      FOREIGN KEY (lead_id)
      REFERENCES crm_tbl_leads(lead_id)
      ON DELETE SET NULL
    )`
  );
};

// ==========================
// NOTES TABLE
// ==========================
const createNotesTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_notes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) UNIQUE NOT NULL,
      notes TEXT NOT NULL,
      lead_id INT NULL,
      follow_id INT NULL,
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_by INT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX (lead_id),
      INDEX (follow_id)
    )`
  );

  // Drop strict foreign keys if table was previously created with them
  const [fks] = await pool.query(
    `SELECT CONSTRAINT_NAME
     FROM information_schema.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'crm_tbl_notes'
       AND CONSTRAINT_TYPE = 'FOREIGN KEY'`
  );
  for (const fk of fks) {
    await pool.query(
      `ALTER TABLE crm_tbl_notes DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``
    );
  }
};

// ==========================
// TASKS TABLE
// ==========================
const createTasksTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_tasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) UNIQUE NOT NULL,
      task TEXT NOT NULL,
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_by INT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`
  );
};

// ==========================
// SERVICE TYPE TABLE
// ==========================
const createServiceTypeTable = async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS crm_tbl_service_type (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) UNIQUE NOT NULL,
      service_name VARCHAR(255) NOT NULL,
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_by INT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`
  );

  // Seed default service types if the table is empty
  const [rows] = await pool.query(
    "SELECT COUNT(*) AS count FROM crm_tbl_service_type"
  );
  if (rows[0].count === 0) {
    const defaultServices = [
      "UI/UX Design",
      "Website Development",
      "Custom Web Application",
      "Mobile App Development",
      "E-commerce Development",
      "SEO / AEO / GEO",
      "AMC / Technology Support",
      "Other Technology Requirement",
      "Social Media",
    ];
    const values = defaultServices.map((name) => [uuidv4(), name, 1]);
    await pool.query(
      "INSERT INTO crm_tbl_service_type (uuid, service_name, created_by) VALUES ?",
      [values]
    );
    console.log("Default service types created");
  }
};

// ==========================
// CREATE ALL TABLES
// ==========================
const createAllTables = async () => {
  try {
    await createUsersTable();
    await createEnquiriesTable();
    await createLeadsTable();
    await createAiModelsTable();
    await createFollowupsTable();
    await createNotesTable();
    await createTasksTable();
    await createServiceTypeTable();
    await createFollowupSummaryTable();
    await createBotSettingsTables();
    await createProjectDetailsTable();

    console.log("Database initialized successfully.");
  } catch (error) {
    console.error("Database initialization failed:", error);
  }
};

module.exports = {
  createAllTables,
};
