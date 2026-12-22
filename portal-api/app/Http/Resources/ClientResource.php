<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ClientResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'website' => $this->website,
            'notes' => $this->notes,
            'archived_at' => $this->deleted_at,
            'status' => $this->trashed() ? 'archived' : 'active',
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'contacts' => ClientContactResource::collection($this->whenLoaded('contacts')),
            'permitted_actions' => $this->when(
                $request->routeIs('clients.index'),
                $this->trashed() ? ['view', 'restore'] : ['view', 'edit', 'archive']
            ),
        ];
    }
}
