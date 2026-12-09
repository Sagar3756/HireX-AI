
import hashlib
import secrets
import getpass

from database import get_connection


def create_password_hash(password):
    salt = secrets.token_bytes(16)

    hashed = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode(),
        salt,
        310000
    )

    return salt.hex() + ":" + hashed.hex()


def create_first_admin():

    print("\n===== HireX-AI First Admin Setup =====\n")

    full_name = input("Enter Admin full name: ").strip()
    username = input("Choose Admin username: ").strip()
    email = input("Enter Admin email: ").strip().lower()

    if not full_name or not username or not email:
        print("Error: All fields are required.")
        return

    password = getpass.getpass("Create Admin password: ")
    confirm_password = getpass.getpass("Confirm Admin password: ")

    if len(password) < 12:
        print("Password must contain at least 12 characters.")
        return

    if password != confirm_password:
        print("Passwords do not match.")
        return

    password_hash = create_password_hash(password)

    with get_connection() as conn:

        existing_admin = conn.execute("""
            SELECT id
            FROM users
            WHERE role = 'Admin'
            LIMIT 1
        """).fetchone()

        if existing_admin:
            print("An Admin account already exists.")
            print("Use the Admin dashboard to create additional Admins.")
            return

        try:
            conn.execute("""
                INSERT INTO users (
                    full_name,
                    username,
                    email,
                    password_hash,
                    role,
                    must_change_password,
                    is_active
                )
                VALUES (%s, %s, %s, %s, 'Admin', FALSE, TRUE)
            """, (
                full_name,
                username,
                email,
                password_hash
            ))

            print("\nAdmin account created successfully!")
            print("Username:", username)
            print("Role: Admin")
            print("You can now log in to HireX-AI.")

        except Exception as error:
            if getattr(error, "sqlstate", None) == "23505":
                print("Error: Username or email already exists.")
            else:
                raise


if __name__ == "__main__":
    create_first_admin()
