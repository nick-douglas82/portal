<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreClientContactRequest;
use App\Http\Requests\UpdateClientContactRequest;
use App\Http\Resources\ClientContactResource;
use App\Models\Client;
use App\Models\ClientContact;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ClientContactController extends Controller
{
    public function index(Request $request, Client $client): AnonymousResourceCollection
    {
        $this->ensureActiveOwner($request, $client);

        return ClientContactResource::collection($client->contacts()->orderBy('id')->paginate(25));
    }

    public function store(StoreClientContactRequest $request, Client $client): JsonResponse
    {
        $this->ensureActiveOwner($request, $client);
        $contact = $client->contacts()->create($request->validated());

        return (new ClientContactResource($contact))->response()->setStatusCode(201);
    }

    public function show(Request $request, Client $client, ClientContact $contact): ClientContactResource
    {
        $this->ensureContact($request, $client, $contact);

        return new ClientContactResource($contact);
    }

    public function update(
        UpdateClientContactRequest $request,
        Client $client,
        ClientContact $contact,
    ): ClientContactResource {
        $this->ensureContact($request, $client, $contact);
        $contact->update($request->validated());

        return new ClientContactResource($contact);
    }

    public function destroy(Request $request, Client $client, ClientContact $contact): JsonResponse
    {
        $this->ensureContact($request, $client, $contact);
        $contact->delete();

        return response()->json(status: 204);
    }

    private function ensureActiveOwner(Request $request, Client $client): void
    {
        abort_unless($client->user_id === $request->user()->id && ! $client->trashed(), 404);
    }

    private function ensureContact(Request $request, Client $client, ClientContact $contact): void
    {
        $this->ensureActiveOwner($request, $client);
        abort_unless($contact->client_id === $client->id, 404);
    }
}
