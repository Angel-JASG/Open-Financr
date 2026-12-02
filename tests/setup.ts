import "dotenv/config"

// Integration tests use the same DATABASE_URL as the app. They truncate tables
// between tests, so never point them at a database you care about.
