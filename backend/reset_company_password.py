from database import get_connection
from main import create_password_hash

username = input("Enter Company username: ").strip()
new_password = input("Enter new permanent password: ")

if len(new_password) < 12:
    print("Password must be at least 12 characters.")
    raise SystemExit

password_hash = create_password_hash(new_password)

with get_connection() as conn:
    result = conn.execute("""
        UPDATE users
        SET password_hash = %s,
            must_change_password = FALSE,
            is_active = TRUE
        WHERE LOWER(username) = LOWER(%s)
          AND role = 'Company'
        RETURNING id, username
    """, (password_hash, username)).fetchone()

if result:
    print("Company password reset successfully.")
    print("Username:", result[1])
else:
    print("Company account not found.")