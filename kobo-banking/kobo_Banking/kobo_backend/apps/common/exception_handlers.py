from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """
    Normalises every DRF error into a consistent envelope so all API
    consumers (frontend, fintech partners) always get the same shape:

        {"error": {"message": "<human-readable string>", "status_code": 4xx}}

    Three cases handled:

    1. detail-keyed responses   {"detail": "Not found."}
       → message = "Not found."

    2. field-level validation   {"email": ["already exists"], "bvn": ["invalid"]}
       → message = "email: already exists. bvn: invalid."
       Fields named "non_field_errors" are promoted without a field prefix.

    3. List of strings          ["This field is required."]
       → message = "This field is required."
    """

    response = exception_handler(exc, context)

    if response is None:
        return None

    data = response.data

    if isinstance(data, dict):
        if "detail" in data:
            # Standard DRF single-message response.
            message = str(data["detail"])
        else:
            # Field-level validation errors — flatten into one sentence.
            parts = []
            for field, errors in data.items():
                if isinstance(errors, list):
                    text = " ".join(str(e) for e in errors)
                else:
                    text = str(errors)

                if field == "non_field_errors":
                    parts.append(text)
                else:
                    # Humanise the field name: bvn → BVN, date_of_birth → Date of birth
                    label = field.upper() if len(field) <= 4 else field.replace("_", " ").capitalize()
                    parts.append(f"{label}: {text}")

            message = "  ".join(parts) if parts else "An error occurred. Please try again."

    elif isinstance(data, list):
        message = "  ".join(str(item) for item in data) or "An error occurred. Please try again."
    else:
        message = str(data) if data else "An error occurred. Please try again."

    response.data = {
        "error": {
            "message": message,
            "status_code": response.status_code,
        }
    }

    return response
