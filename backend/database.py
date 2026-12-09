
import os
import psycopg


def get_connection():
    db_password = os.getenv("DB_PASSWORD")

    if not db_password:
        raise RuntimeError(
            "DB_PASSWORD is not set. Please configure your PostgreSQL password."
        )

    return psycopg.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.getenv("DB_NAME", "hirex_ai"),
        user=os.getenv("DB_USER", "postgres"),
        password=db_password
    )


def create_tables():
    with get_connection() as conn:

        # Create the table if it does not already exist.
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                full_name VARCHAR(150) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role VARCHAR(20) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Add the additional columns safely.
        conn.execute("""
            ALTER TABLE users
            ADD COLUMN IF NOT EXISTS username VARCHAR(50)
        """)

        conn.execute("""
            ALTER TABLE users
            ADD COLUMN IF NOT EXISTS must_change_password
            BOOLEAN NOT NULL DEFAULT FALSE
        """)

        conn.execute("""
            ALTER TABLE users
            ADD COLUMN IF NOT EXISTS is_active
            BOOLEAN NOT NULL DEFAULT TRUE
        """)

        # Prevent duplicate usernames, ignoring capitalization.
        conn.execute("""
            CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique
            ON users (LOWER(username))
        """)
