import secrets


def generate_random_username():

    return secrets.token_hex(6)