-- Reemplaza ambos identificadores por los UUID de Authentication > Users.
insert into wish_private.book(creator,recipient,tickets)
values ('UUID_CREADOR','UUID_DESTINATARIO',$tickets$[
  {
    "id": "0247978d-fe3e-4593-9ec3-c6163950e051",
    "title": "Noche de cine",
    "body": "Elige la película. Yo preparo las palomitas y traigo tu dulce favorito.",
    "category": "Cine",
    "secret": false,
    "active": true,
    "unlock": "",
    "limit": 2
  },
  {
    "id": "d3c0fe02-1b70-4380-a98f-7d4f35f4815f",
    "title": "Cena para dos",
    "body": "Una mesa para dos en tu restaurante favorito. Esta vez invito yo.",
    "category": "Comida",
    "secret": false,
    "active": true,
    "unlock": "",
    "limit": 1
  },
  {
    "id": "0f076513-fd51-44ed-a2d8-f50ac87bf3aa",
    "title": "Escapada al mar",
    "body": "Un día de paseo, fotos y atardecer junto al mar.",
    "category": "Paseos",
    "secret": false,
    "active": true,
    "unlock": "",
    "limit": 1
  },
  {
    "id": "a82060a3-9c87-4baa-9a1e-9e5349fce0fd",
    "title": "Café y algo dulce",
    "body": "Una tarde sin apuro con café y pastel.",
    "category": "Comida",
    "secret": false,
    "active": true,
    "unlock": "",
    "limit": 0
  },
  {
    "id": "9706e96a-031a-428d-9833-0cc6eed545c0",
    "title": "Pícnic al atardecer",
    "body": "Manta, fruta y una tarde en el parque.",
    "category": "Paseos",
    "secret": true,
    "active": true,
    "unlock": "",
    "limit": 1
  },
  {
    "id": "bf61bc4d-07a0-43ab-ab6e-3de3cd0c4aa3",
    "title": "Un deseo libre",
    "body": "Pide un plan que te haga ilusión y lo organizamos juntos.",
    "category": "Especial",
    "secret": false,
    "active": true,
    "unlock": "",
    "limit": 1
  }
]$tickets$::jsonb);
