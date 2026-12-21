<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 20);
            $table->string('name', 150);
            $table->string('name_key', 150);
            $table->string('active_name_key', 150)->nullable();
            $table->string('email', 254)->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('website', 2048)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['user_id', 'active_name_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clients');
    }
};
