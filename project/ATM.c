#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define MAX_USERS 100

typedef struct {
    char username[50];
    char password[50];
    double balance;
} User;
User users[MAX_USERS];
int userCount = 0;
void registerUser() {
    if (userCount >= MAX_USERS) {
        printf("User limit reached. Cannot register more users.\n");
        return;
    }
    char username[50], password[50];
    printf("Enter username: ");
    scanf("%s", username);
    printf("Enter password: ");
    scanf("%s", password);
    
    for (int i = 0; i < userCount; i++) {
        if (strcmp(users[i].username, username) == 0) {
            printf("Username already exists. Please choose a different username.\n");
            return;
        }
    }
    
    strcpy(users[userCount].username, username);
    strcpy(users[userCount].password, password);
    users[userCount].balance = 0.0;
    userCount++;
    printf("User registered successfully!\n");
}

int loginUser() {
    char username[50], password[50];
    printf("Enter username: ");
    scanf("%s", username);
    printf("Enter password: ");
    scanf("%s", password);
    
    for (int i = 0; i < userCount; i++) {
        if (strcmp(users[i].username, username) == 0 && strcmp(users[i].password, password) == 0) {
            printf("Login successful!\n");
            return i; // Return the index of the logged-in user
        }
    }
    printf("Invalid username or password. Please try again.\n");
    return -1; // Return -1 if login fails
}

void deposit(int userIndex) {
    double amount;
    printf("Enter amount to deposit: ");
    scanf("%lf", &amount);
    if (amount > 0) {
        users[userIndex].balance += amount;
        printf("Deposit successful! New balance: %.2lf\n", users[userIndex].balance);
    } else {
        printf("Invalid amount. Please enter a positive number.\n");
    }
}


void withdraw(int userIndex) {
    double amount;
    printf("Enter amount to withdraw: ");
    scanf("%lf", &amount);
    if (amount > 0 && amount <= users[userIndex].balance) {
        users[userIndex].balance -= amount;
        printf("Withdrawal successful! New balance: %.2lf\n", users[userIndex].balance);
    } else {
        printf("Invalid amount. Please enter a positive number that does not exceed your balance.\n");
    }
}


void checkBalance(int userIndex) {
    printf("Your current balance is: %.2lf\n", users[userIndex].balance);
}

int main() {
    int choice, userIndex = -1;
    while (1) {
        printf("\nATM Menu:\n");
        printf("1. Register\n");
        printf("2. Login\n");
        printf("3. Deposit\n");
        printf("4. Withdraw\n");
        printf("5. Check Balance\n");
        printf("6. Exit\n");
        printf("Enter your choice: ");
        scanf("%d", &choice);
        
        switch (choice) {
            case 1:
                registerUser();
                break;
            case 2:
                userIndex = loginUser();
                break;
            case 3:
                if (userIndex != -1) {
                    deposit(userIndex);
                } else {
                    printf("Please login first.\n");
                }
                break;
            case 4:
                if (userIndex != -1) {
                    withdraw(userIndex);
                } else {
                    printf("Please login first.\n");
                }
                break;
            case 5:
                if (userIndex != -1) {
                    checkBalance(userIndex);
                } else {
                    printf("Please login first.\n");
                }
                break;
            case 6:
                printf("Thank you for using the ATM. Goodbye!\n");
                exit(0);
            default:
                printf("Invalid choice. Please try again.\n");
        }
    }
    return 0;
}