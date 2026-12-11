# Modelo de dados · Clínica Veterinária Sol

Entidades: **users** (tutores), **pets**, **specialties** (especialidades) e **doctors** (veterinários).

- **1×N**: um tutor tem vários pets (`pets.id_user`), e uma especialidade tem vários veterinários (`doctors.id_specialty`).
- **N×N**: tutores ↔ veterinários, pela tabela pivô `doctor_user` ("meus veterinários").
- **Imagem**: `doctors.picture` guarda o nome do arquivo da foto do veterinário. `users.picture` guarda a foto do tutor.
- **Chat**: a sala é um veterinário. Só entra quem tem registro em `doctor_user`. As mensagens ficam em `messages`.

```mermaid
erDiagram
    users {
        int id PK
        text name
        text email UK
        text password "hash bcrypt"
        text picture "foto do tutor"
    }
    pets {
        int id PK
        int id_user FK
        text name
        text species
        text breed
    }
    specialties {
        int id PK
        text name UK
    }
    doctors {
        int id PK
        text name
        text crmv UK
        int id_specialty FK
        text picture "foto do veterinario"
    }
    doctor_user {
        int id PK
        int id_user FK
        int id_doctor FK
    }
    messages {
        int id PK
        int id_doctor FK
        int id_user FK
        text text
    }

    users ||--o{ pets : "1xN"
    specialties ||--o{ doctors : "1xN"
    users ||--o{ doctor_user : "NxN"
    doctors ||--o{ doctor_user : "NxN"
    doctors ||--o{ messages : "sala"
    users ||--o{ messages : "autor"
```
