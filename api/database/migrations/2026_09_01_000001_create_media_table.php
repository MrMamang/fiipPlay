<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('title')->unique();
            $table->string('type');
            $table->json('genres');
            $table->unsignedSmallInteger('year');
            $table->decimal('score', 3, 1)->nullable();
            $table->unsignedInteger('episodes')->nullable();
            $table->string('status')->nullable();
            $table->unsignedInteger('duration_minutes')->nullable();
            $table->boolean('is_available')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
